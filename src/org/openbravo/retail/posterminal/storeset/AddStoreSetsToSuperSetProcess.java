/*
 ************************************************************************************
 * Copyright (C) 2023 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

package org.openbravo.retail.posterminal.storeset;

import java.util.HashMap;
import java.util.Map;

import org.apache.log4j.Logger;
import org.codehaus.jettison.json.JSONArray;
import org.codehaus.jettison.json.JSONException;
import org.codehaus.jettison.json.JSONObject;
import org.openbravo.base.provider.OBProvider;
import org.openbravo.client.application.process.BaseProcessActionHandler;
import org.openbravo.client.application.process.ResponseActionsBuilder.MessageType;
import org.openbravo.dal.core.OBContext;
import org.openbravo.dal.service.OBDal;
import org.openbravo.erpCommon.utility.OBMessageUtils;
import org.openbravo.retail.posterminal.StoreSet;
import org.openbravo.retail.posterminal.StoreSetIncluded;
import org.openbravo.service.db.DbUtility;

public class AddStoreSetsToSuperSetProcess extends BaseProcessActionHandler {

  private static final Logger log = Logger.getLogger(AddStoreSetsToSuperSetProcess.class);

  private static final String MESSAGE = "message";
  private static final String MESSAGE_SEVERITY = "severity";
  private static final String MESSAGE_TEXT = "text";
  private static final String MESSAGE_SUCCESS = "success";
  private static final String MESSAGE_ERROR = "error";

  @Override
  protected JSONObject doExecute(Map<String, Object> parameters, String content) {
    JSONObject jsonResponse = new JSONObject();
    OBContext.setAdminMode(true);
    try {
      JSONObject jsonRequest = new JSONObject(content);
      final String storeSetId = jsonRequest.getString("inpobpostoreSetId");
      StoreSet storeSet = OBDal.getInstance().get(StoreSet.class, storeSetId);
      JSONObject params = jsonRequest.getJSONObject("_params");
      JSONObject grid = params.has("RegularStoreSetsSelector")
          ? params.getJSONObject("RegularStoreSetsSelector")
          : new JSONObject();
      JSONArray selected = grid.has("_selection") ? grid.getJSONArray("_selection")
          : new JSONArray();

      int total = processRegularStoreSets(storeSet, selected);

      Map<String, String> map = new HashMap<>();
      map.put("storeSetsNumber", Integer.toString(total));
      map.put("storeSetName", storeSet.getName());

      String messageText = OBMessageUtils.messageBD("OBPOS_AddStoreSetsToSuperSetResult");
      JSONObject msg = new JSONObject();
      msg.put(MESSAGE_SEVERITY, MESSAGE_SUCCESS);
      msg.put(MESSAGE_TEXT, OBMessageUtils.parseTranslation(messageText, map));
      jsonResponse.put(MESSAGE, msg);

    } catch (Exception e) {
      log.error("Error in Add Store Sets To Super Set Process", e);
      OBDal.getInstance().rollbackAndClose();
      Throwable ex = DbUtility.getUnderlyingSQLException(e);
      String errorText = OBMessageUtils.translateError(ex.getMessage()).getMessage();
      return getResponseBuilder()
          .retryExecution(MessageType.ERROR, OBMessageUtils.messageBD(MESSAGE_ERROR), errorText)
          .build();
    } finally {
      OBContext.restorePreviousMode();
    }

    return jsonResponse;
  }

  private int processRegularStoreSets(StoreSet storeSet, JSONArray selected) throws JSONException {
    int count = 0;
    for (int i = 0; i < selected.length(); i++) {
      JSONObject selectedJSON = selected.getJSONObject(i);
      String regularStoreSetId = selectedJSON.getString("id");
      String isIncluded = selectedJSON.getString("isIncluded");
      final StoreSet regularStoreSet = OBDal.getInstance().get(StoreSet.class, regularStoreSetId);
      StoreSetIncluded storeSetIncluded = OBProvider.getInstance().get(StoreSetIncluded.class);
      storeSetIncluded.setOrganization(storeSet.getOrganization());
      storeSetIncluded.setStoreSet(storeSet);
      storeSetIncluded.setIncludedStoreSet(regularStoreSet);
      storeSetIncluded.setIsIncluded(isIncluded);
      OBDal.getInstance().save(storeSetIncluded);
      count++;
    }
    OBDal.getInstance().flush();
    return count;
  }

}
