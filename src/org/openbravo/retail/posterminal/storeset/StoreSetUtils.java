/*
 ************************************************************************************
 * Copyright (C) 2022-2023 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

package org.openbravo.retail.posterminal.storeset;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.Date;
import java.util.HashMap;
import java.util.LinkedList;
import java.util.List;
import java.util.Map;
import java.util.Map.Entry;

import org.apache.commons.lang.time.DateUtils;
import org.openbravo.erpCommon.utility.OBDateUtils;
import org.openbravo.model.common.enterprise.Organization;
import org.openbravo.retail.posterminal.StoreSet;
import org.openbravo.retail.posterminal.StoreSetIncluded;
import org.openbravo.retail.posterminal.StoreSetStore;

/**
 * Utilities to manage Store Sets.
 */
public class StoreSetUtils {
  private StoreSetUtils() {
    throw new IllegalStateException("Utility class");
  }

  /**
   * Returns a filtered list of StoreSetStore belonging to a StoreSet, with the stores whose start
   * and end date is in a date range
   * 
   * @see StoreSetUtils#getStoreSetStoreList(StoreSet storeSet, Date startDate, Date endDate)
   * 
   * @param storeSet
   *          StoreSet where to get the filtered StoreSetStore.
   * @param startDate
   *          Date range start date.
   * @param endDate
   *          Date range end date.
   * @return List<StoreSetStoreResult> filtered.
   */
  public static List<StoreSetStoreResult> getStoreSetStoreList(StoreSet storeSet, Date startDate,
      Date endDate) {
    List<StoreSetStoreResult> storesIncluded = new ArrayList<>();
    if (storeSet.getType().equals("R")) {
      storesIncluded
          .addAll(getStoresInDateRange(storeSet.getOBPOSStoreSetStoreList(), startDate, endDate));
    } else if (storeSet.getType().equals("S")) {
      storesIncluded.addAll(getStoresSuperSet(storeSet, startDate, endDate));
    }
    return storesIncluded;
  }

  /**
   * Returns a filtered list of StoreSetStore belonging to a StoreSet of type Super Set, with the
   * stores whose start and end date is in a date range
   * 
   * @see StoreSetUtils#getStoresSuperSet(StoreSet storeSet, Date startDate, Date endDate)
   * 
   * @param storeSet
   *          StoreSet of type Super Set where to get the filtered StoreSetStore.
   * @param startDate
   *          Date range start date.
   * @param endDate
   *          Date range end date.
   * @return List<StoreSetStoreResult> filtered.
   */
  public static List<StoreSetStoreResult> getStoresSuperSet(StoreSet storeSet, Date startDate,
      Date endDate) {
    Map<String, List<StoreSetStoreResult>> includedStores = new HashMap<>();
    Map<String, List<StoreSetStoreResult>> excludedStores = new HashMap<>();
    for (StoreSetIncluded storeSetIncluded : storeSet.getOBPOSStoreSetIncludedList()) {
      List<StoreSetStoreResult> storesInDateRange = getStoresInDateRange(
          storeSetIncluded.getIncludedStoreSet().getOBPOSStoreSetStoreList(), startDate, endDate);
      for (StoreSetStoreResult store : storesInDateRange) {
        store.setStoreSet(storeSetIncluded.getStoreSet());
        if (storeSetIncluded.getIsIncluded().equals("Y")) {
          List<StoreSetStoreResult> storesList = includedStores
              .containsKey(store.getStore().getId()) ? includedStores.get(store.getStore().getId())
                  : new ArrayList<>();
          storesList.add(store);
          includedStores.put(store.getStore().getId(), storesList);
        } else if (storeSetIncluded.getIsIncluded().equals("N")) {
          List<StoreSetStoreResult> storesList = excludedStores
              .containsKey(store.getStore().getId()) ? excludedStores.get(store.getStore().getId())
                  : new ArrayList<>();
          storesList.add(store);
          excludedStores.put(store.getStore().getId(), storesList);
        }
      }
    }
    return getStoresDateRangeDifference(includedStores, excludedStores);
  }

  /**
   * Returns a filtered list of StoreSetStore, with the stores whose start and end date is in a date
   * range
   * 
   * @see StoreSetUtils#getStoresInDateRange(List stores, Date startDate, Date endDate)
   * 
   * @param stores
   *          List<StoreSetStore> where to get the filtered StoreSetStore.
   * @param startDate
   *          Date range start date.
   * @param endDate
   *          Date range end date.
   * @return List<StoreSetStoreResult> filtered.
   */
  public static List<StoreSetStoreResult> getStoresInDateRange(List<StoreSetStore> stores,
      Date startDate, Date endDate) {
    List<StoreSetStoreResult> storesInDateRange = new ArrayList<>();
    for (StoreSetStore store : stores) {
      if ((endDate == null || store.getStartDate().compareTo(endDate) <= 0)
          && (store.getEndDate() == null || (store.getEndDate().compareTo(startDate) >= 0
              && store.getEndDate().compareTo(OBDateUtils.truncate(new Date())) >= 0))
          && Boolean.TRUE.equals(store.isActive())) {
        StoreSetStoreResult vStore = new StoreSetStoreResult();
        vStore.setStore(store.getStore());
        vStore.setStoreSet(store.getStoreSet());
        vStore.setStartDate(getBiggerDate(startDate, store.getStartDate()));
        vStore.setEndDate(getSmallerDate(endDate, store.getEndDate()));
        storesInDateRange.add(vStore);
      }
    }
    return storesInDateRange;
  }

  private static Date getBiggerDate(Date date1, Date date2) {
    if (date1 != null && date2 != null) {
      return date1.compareTo(date2) > 0 ? date1 : date2;
    }
    return date1 == null ? date1 : date2;
  }

  private static Date getSmallerDate(Date date1, Date date2) {
    if (date1 != null && date2 != null) {
      return date1.compareTo(date2) < 0 ? date1 : date2;
    }
    return date1 != null ? date1 : date2;
  }

  /**
   * Returns a list of StoreSetStore, merging the stores whose date range has overlap
   * 
   * @see StoreSetUtils#getStoresWithoutOverlap(List storesWithOverlap)
   * 
   * @param storesWithOverlap
   *          List<StoreSetStoreResult> stores to merge.
   * @return List<StoreSetStoreResult> merged.
   */
  public static List<StoreSetStoreResult> getStoresWithoutOverlap(
      List<StoreSetStoreResult> storesWithOverlap) {
    LinkedList<StoreSetStoreResult> storesWithoutOverlap = new LinkedList<>();
    // Sort by StartDate
    storesWithOverlap.sort(Comparator.comparing(StoreSetStoreResult::getStartDate));
    for (StoreSetStoreResult store : storesWithOverlap) {
      // No overlap with the previous interval, append it.
      if (storesWithoutOverlap.isEmpty()
          || (storesWithoutOverlap.getLast().getEndDate() != null && storesWithoutOverlap.getLast()
              .getEndDate()
              .before(DateUtils.addDays(store.getStartDate(), -1)))) {
        storesWithoutOverlap.add(store);
      } else { // There is overlap
        storesWithoutOverlap.getLast()
            .setEndDate(
                getBiggerDate(storesWithoutOverlap.getLast().getEndDate(), store.getEndDate()));
      }
    }

    return storesWithoutOverlap;
  }

  private static List<StoreSetStoreResult> getStoresDateRangeDifference(
      Map<String, List<StoreSetStoreResult>> includedStores,
      Map<String, List<StoreSetStoreResult>> excludedStores) {
    List<StoreSetStoreResult> storeSetStoreList = new ArrayList<>();
    for (Entry<String, List<StoreSetStoreResult>> entry : includedStores.entrySet()) {
      List<StoreSetStoreResult> includedStoreslist = getStoresWithoutOverlap(entry.getValue());
      if (excludedStores.containsKey(entry.getKey())) {
        List<StoreSetStoreResult> excludedStoreslist = getStoresWithoutOverlap(
            excludedStores.get(entry.getKey()));
        for (StoreSetStoreResult storeExcluded : excludedStoreslist) {
          List<StoreSetStoreResult> includedStoreslistAux = new ArrayList<>();
          for (StoreSetStoreResult storeIncluded : includedStoreslist) {
            includedStoreslistAux
                .addAll(getStoresDateRangeDifference(storeIncluded, storeExcluded));
          }
          includedStoreslist = includedStoreslistAux;
        }
      }
      storeSetStoreList.addAll(includedStoreslist);
    }
    return storeSetStoreList;
  }

  /**
   * Returns a list of StoreSetStore, subtracting the date range of one StoreSetStore from another
   * StoreSetStore
   * 
   * @see StoreSetUtils#getStoresDateRangeDifference(StoreSetStoreResult storeIncluded,
   *      StoreSetStoreResult storeExcluded)
   * 
   * @param storeIncluded
   *          StoreSetStore store with the date range to include.
   * @param storeExcluded
   *          StoreSetStore store with the date range to exclude.
   * @return List<StoreSetStoreResult> resulting.
   */
  public static List<StoreSetStoreResult> getStoresDateRangeDifference(
      StoreSetStoreResult storeIncluded, StoreSetStoreResult storeExcluded) {
    List<StoreSetStoreResult> storeSetStoreList = new ArrayList<>();
    StoreSetStoreResult store;
    if (storeIncluded.getStartDate().compareTo(storeExcluded.getStartDate()) < 0) {
      store = new StoreSetStoreResult();
      store.setStore(storeIncluded.getStore());
      store.setStoreSet(storeIncluded.getStoreSet());
      store.setStartDate(storeIncluded.getStartDate());
      store.setEndDate(storeIncluded.getEndDate() != null
          && storeIncluded.getEndDate().compareTo(storeExcluded.getStartDate()) < 0
              ? storeIncluded.getEndDate()
              : DateUtils.addDays(storeExcluded.getStartDate(), -1));
      storeSetStoreList.add(store);
    }
    if (storeExcluded.getEndDate() != null && (storeIncluded.getEndDate() == null
        || storeIncluded.getEndDate().compareTo(storeExcluded.getEndDate()) > 0)) {
      store = new StoreSetStoreResult();
      store.setStore(storeIncluded.getStore());
      store.setStoreSet(storeIncluded.getStoreSet());
      store.setStartDate(storeExcluded.getEndDate().compareTo(storeIncluded.getStartDate()) < 0
          ? storeIncluded.getStartDate()
          : DateUtils.addDays(storeExcluded.getEndDate(), 1));
      store.setEndDate(storeIncluded.getEndDate());
      storeSetStoreList.add(store);
    }
    return storeSetStoreList;
  }

  public static class StoreSetStoreResult {
    private Organization store;
    private Date startDate;
    private Date endDate;
    private StoreSet storeSet;

    public Organization getStore() {
      return store;
    }

    public void setStore(Organization store) {
      this.store = store;
    }

    public Date getStartDate() {
      return startDate;
    }

    public void setStartDate(Date startDate) {
      this.startDate = startDate;
    }

    public Date getEndDate() {
      return endDate;
    }

    public void setEndDate(Date endDate) {
      this.endDate = endDate;
    }

    public StoreSet getStoreSet() {
      return storeSet;
    }

    public void setStoreSet(StoreSet storeSet) {
      this.storeSet = storeSet;
    }
  }
}
