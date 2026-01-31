/*
 ************************************************************************************
 * Copyright (C) 2023-2024 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */
package org.openbravo.retail.posterminal;

import javax.servlet.ServletException;

import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;
import org.codehaus.jettison.json.JSONException;
import org.codehaus.jettison.json.JSONObject;
import org.openbravo.dal.core.OBContext;
import org.openbravo.dal.service.OBDal;
import org.openbravo.service.json.JsonConstants;

public class ResetForceFullRefreshStatus extends JSONProcessSimple {
  private static final Logger log = LogManager.getLogger();

  @Override
  public JSONObject exec(JSONObject jsonsent) throws JSONException, ServletException {
    JSONObject result = new JSONObject();
    OBContext.setAdminMode(false);

    try {
      String terminalId = jsonsent.getString("pos");
      OBPOSApplications terminal = OBDal.getInstance().get(OBPOSApplications.class, terminalId);
      terminal.setObposForceFullRefresh(false);
      OBDal.getInstance().save(terminal);
      OBDal.getInstance().flush();
      result.put(JsonConstants.RESPONSE_STATUS, JsonConstants.RPCREQUEST_STATUS_SUCCESS);

    } catch (Exception e) {
      log.error("Error while reseting force full resfresh", e);
      result.put(JsonConstants.RESPONSE_ERROR, e.getMessage());
      result.put(JsonConstants.RESPONSE_STATUS, JsonConstants.RPCREQUEST_STATUS_FAILURE);
    } finally {
      OBContext.restorePreviousMode();
    }
    return result;
  }
}
