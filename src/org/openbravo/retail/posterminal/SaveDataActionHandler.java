/*
 ************************************************************************************
 * Copyright (C) 2012-2023 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */
package org.openbravo.retail.posterminal;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;

import javax.enterprise.context.ApplicationScoped;

import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;
import org.codehaus.jettison.json.JSONArray;
import org.codehaus.jettison.json.JSONException;
import org.codehaus.jettison.json.JSONObject;
import org.openbravo.client.kernel.BaseActionHandler;
import org.openbravo.client.kernel.RequestContext;
import org.openbravo.dal.core.OBContext;
import org.openbravo.dal.service.OBDal;
import org.openbravo.erpCommon.utility.Utility;
import org.openbravo.service.db.DalConnectionProvider;

@ApplicationScoped
public class SaveDataActionHandler extends BaseActionHandler {
  private static final Logger log = LogManager.getLogger();

  @Override
  public JSONObject execute(Map<String, Object> parameters, String content) {
    JSONArray errorIds = null;
    List<OBPOSErrors> errors = new ArrayList<>();
    boolean hasErrorEntry = false;
    try {
      OBContext.setAdminMode(false);

      errorIds = new JSONArray(content);
      for (int i = 0; i < errorIds.length(); i++) {
        String errorId = errorIds.getString(i);
        OBPOSErrors error = OBDal.getInstance().get(OBPOSErrors.class, errorId);
        errors.add(error);
      }

      Collections.sort(errors, new ErrorComparator());

      for (OBPOSErrors error : errors) {
        final boolean processed = POSUtils.processErrorEntry(error);
        if (!processed) {
          hasErrorEntry = true;
        }
      }

      JSONObject result = new JSONObject();
      try {
        result.put("message",
            Utility.messageBD(new DalConnectionProvider(false),
                hasErrorEntry ? "OBPOS_ErrorWhileSaving" : "OBPOS_OrderSavedSuccessfully",
                RequestContext.get().getVariablesSecureApp().getLanguage()));
      } catch (JSONException e) {
        // won't happen
      }
      return result;
    } catch (Exception e) {
      log.error("Error while processing the record", e);
      JSONObject result = new JSONObject();
      try {
        result.put("message", Utility.messageBD(new DalConnectionProvider(false),
            "OBPOS_ErrorWhileSaving", RequestContext.get().getVariablesSecureApp().getLanguage()));
      } catch (JSONException je) {
        // won't happen
      }
      return result;
    } finally {
      OBContext.restorePreviousMode();
    }
  }

}
