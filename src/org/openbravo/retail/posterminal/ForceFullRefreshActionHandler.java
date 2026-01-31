/*
 ************************************************************************************
 * Copyright (C) 2023 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

package org.openbravo.retail.posterminal;

import java.util.Map;

import org.codehaus.jettison.json.JSONArray;
import org.codehaus.jettison.json.JSONException;
import org.codehaus.jettison.json.JSONObject;
import org.openbravo.base.exception.OBException;
import org.openbravo.client.kernel.BaseActionHandler;
import org.openbravo.dal.service.OBDal;

public class ForceFullRefreshActionHandler extends BaseActionHandler {
  JSONObject object = new JSONObject();

  public static String[] toStringArray(JSONArray array) {
    if (array == null) {
      return new String[0];
    }

    String[] arr = new String[array.length()];
    for (int i = 0; i < arr.length; i++) {
      arr[i] = array.optString(i);
    }
    return arr;
  }

  protected String[] getTerminalIds(String content) {
    try {
      JSONObject jsonContent = new JSONObject(content);
      return toStringArray(jsonContent.getJSONArray("recordIds"));
    } catch (JSONException e) {
      throw new OBException(e);
    }
  }

  public boolean validate() {
    return true;
  }

  @Override
  protected JSONObject execute(Map<String, Object> parameters, String content) {
    JSONObject value = new JSONObject();
    String[] terminalIds = getTerminalIds(content);

    for (String terminalId : terminalIds) {
      OBPOSApplications terminal = OBDal.getInstance().get(OBPOSApplications.class, terminalId);
      terminal.setObposForceFullRefresh(true);
    }

    return value;
  }
}
