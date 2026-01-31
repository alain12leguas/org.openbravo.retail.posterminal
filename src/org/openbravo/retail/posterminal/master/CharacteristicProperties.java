/*
 ************************************************************************************
 * Copyright (C) 2015-2021 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */
package org.openbravo.retail.posterminal.master;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.apache.commons.lang.StringUtils;
import org.openbravo.client.kernel.ComponentProvider.Qualifier;
import org.openbravo.dal.core.OBContext;
import org.openbravo.erpCommon.businessUtility.Preferences;
import org.openbravo.erpCommon.utility.PropertyException;
import org.openbravo.mobile.core.model.HQLProperty;
import org.openbravo.mobile.core.model.ModelExtension;

@Qualifier(Characteristic.characteristicPropertyExtension)
public class CharacteristicProperties extends ModelExtension {

  @Override
  public List<HQLProperty> getHQLProperties(Object params) {
    final boolean isCrossStoreSearch = isCrossStoreSearch(params);
    boolean isRemote = getPreference("OBPOS_remote.product") || isCrossStoreSearch;
    boolean isTranslationEnabled = getPreference("OBPOS_TranslateProducts")
        && OBContext.hasTranslationInstalled() && !isRemote;

    final ArrayList<HQLProperty> list = new ArrayList<>();
    list.add(new HQLProperty("ch.id", "id"));

    String trlName = "ch.name";
    if (isTranslationEnabled) {
      trlName = "coalesce((select ct.name from CharacteristicTrl AS ct where ct.language='"
          + OBContext.getOBContext().getLanguage().getLanguage()
          + "' and ct.characteristic=ch), ch.name)";
    }
    list.add(new HQLProperty(trlName, "_identifier"));

    list.add(new HQLProperty("ch.active", "active"));
    return list;
  }

  private boolean getPreference(final String preference) {
    OBContext.setAdminMode(false);
    boolean value;
    try {
      value = StringUtils.equals(Preferences.getPreferenceValue(preference, true,
          OBContext.getOBContext().getCurrentClient(),
          OBContext.getOBContext().getCurrentOrganization(), OBContext.getOBContext().getUser(),
          OBContext.getOBContext().getRole(), null), "Y");
    } catch (PropertyException e) {
      value = false;
    } finally {
      OBContext.restorePreviousMode();
    }
    return value;
  }

  private static boolean isCrossStoreSearch(final Object params) {
    boolean isCrossStoreSearch = false;
    if (params != null) {
      @SuppressWarnings("unchecked")
      final Map<String, Object> args = (HashMap<String, Object>) params;
      if (args.containsKey("isCrossStoreSearch")) {
        return (boolean) args.get("isCrossStoreSearch");
      }
    }
    return isCrossStoreSearch;
  }

}
