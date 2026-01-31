/*
 ************************************************************************************
 * Copyright (C) 2022 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */
package org.openbravo.retail.posterminal.storeset;

import java.util.Collections;
import java.util.Map;
import java.util.Optional;

import javax.enterprise.context.ApplicationScoped;

import org.openbravo.retail.posterminal.StoreSetPriceAdjustment;
import org.openbravo.retail.discounts.DiscountRuleFilter;
import org.openbravo.retail.discounts.DiscountRuleFilterProvider;

/**
 * Includes the filter by store set defined through records of {@link StoreSetPriceAdjustment} to
 * the query executed by the discounts web service in order to discard those discount rules which do
 * not apply because of its store set configuration.
 */
@ApplicationScoped
public class StoreSetDiscountRuleFilterProvider implements DiscountRuleFilterProvider {

  private static final String FILTER_CLAUSE =
  // @formatter:off
      "select 1" +
      "  from OBPOS_StoreSetPriceAdjustment pass, OBPOS_StoreSet st" +
      " where st = pass.storeSet" +
      "  and st.active = true" +
      "  and pass.priceAdjustment = pa" + 
      "  and pass.active = 'Y'" +
      "  and (exists(" +
      "             select 1" +
      "               from OBPOS_StoreSetStore s" +
      "              where s.store.id = :orgId" +
      "               and s.storeSet = st" +
      "               and s.active = true" +
      "               and s.startDate <= :startingDate" +
      "               and (s.endDate is null or s.endDate >= :startingDate)" +
      "            )" +
      "       or exists(" +
      "                 select 1" +
      "                   from OBPOS_StoreSetIncluded inc, OBPOS_StoreSetStore s" +
      "                  where inc.includedStoreSet = s.storeSet" +
      "                   and inc.storeSet = st" +
      "                   and inc.isIncluded = 'Y'" +
      "                   and inc.active = true" +
      "                   and s.active = true" +
      "                   and s.startDate <= :startingDate" +
      "                   and (s.endDate is null or s.endDate >= :startingDate)" +
      "                   and not exists (" +
      "                                   select 1" +
      "                                     from OBPOS_StoreSetIncluded exc, OBPOS_StoreSetStore s2" +
      "                                    where exc.includedStoreSet = s2.storeSet" +
      "                                     and exc.storeSet = inc.storeSet" +
      "                                     and exc.isIncluded = 'N'" +
      "                                     and exc.active = true" +
      "                                     and s2.active = true" +
      "                                     and s2.startDate <= :startingDate" +
      "                                     and (s2.endDate is null or s2.endDate >= :startingDate)" +
      "                                   )" +
      "                )" +
      "      )";
  // @formatter:on

  @Override
  public Optional<DiscountRuleFilter> getDiscountRuleFilter(Map<String, Object> ticketData) {
    // @formatter:off
    String hql= "  and ((pa.obposStoreSetSelection ='N' and exists (" + FILTER_CLAUSE + "))" +
                "    or (pa.obposStoreSetSelection ='Y' and not exists (" + FILTER_CLAUSE + ")))";
    // @formatter:on
    return Optional.of(new DiscountRuleFilter(hql, Collections.emptyMap()));
  }
}
