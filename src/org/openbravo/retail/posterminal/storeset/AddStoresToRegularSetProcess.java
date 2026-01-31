/*
 ************************************************************************************
 * Copyright (C) 2023 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

package org.openbravo.retail.posterminal.storeset;

import java.text.ParseException;
import java.util.Date;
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
import org.openbravo.model.common.enterprise.Organization;
import org.openbravo.retail.posterminal.StoreSet;
import org.openbravo.retail.posterminal.StoreSetStore;
import org.openbravo.service.db.DbUtility;
import org.openbravo.service.json.JsonUtils;

public class AddStoresToRegularSetProcess extends BaseProcessActionHandler {

  private static final Logger log = Logger.getLogger(AddStoresToRegularSetProcess.class);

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
      final String storeSetId = jsonRequest.getString("inpobposStoreSetId");
      StoreSet storeSet = OBDal.getInstance().get(StoreSet.class, storeSetId);
      JSONObject params = jsonRequest.getJSONObject("_params");
      JSONObject grid = params.has("StoresSelector") ? params.getJSONObject("StoresSelector")
          : new JSONObject();
      JSONArray selected = grid.has("_selection") ? grid.getJSONArray("_selection")
          : new JSONArray();

      int total = processStores(storeSet, selected);

      Map<String, String> map = new HashMap<>();
      map.put("storesNumber", Integer.toString(total));
      map.put("storeSetName", storeSet.getName());

      String messageText = OBMessageUtils.messageBD("OBPOS_AddStoresToRegularSetResult");
      JSONObject msg = new JSONObject();
      msg.put(MESSAGE_SEVERITY, MESSAGE_SUCCESS);
      msg.put(MESSAGE_TEXT, OBMessageUtils.parseTranslation(messageText, map));
      jsonResponse.put(MESSAGE, msg);

    } catch (Exception e) {
      log.error("Error in Add Stores To Regular Set Process", e);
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

  private int processStores(StoreSet storeSet, JSONArray selected)
      throws JSONException, ParseException {
    int count = 0;
    for (int i = 0; i < selected.length(); i++) {
      JSONObject selectedJSON = selected.getJSONObject(i);
      String storeId = selectedJSON.getString("id");
      Date storeStartDate = !selectedJSON.isNull("startDate")
          ? JsonUtils.createDateFormat().parse(selectedJSON.getString("startDate"))
          : null;
      Date storeEndDate = !selectedJSON.isNull("endDate")
          ? JsonUtils.createDateFormat().parse(selectedJSON.getString("endDate"))
          : null;
      final Organization store = OBDal.getInstance().get(Organization.class, storeId);
      StoreSetStore storeSetStore = OBProvider.getInstance().get(StoreSetStore.class);
      storeSetStore.setOrganization(storeSet.getOrganization());
      storeSetStore.setStoreSet(storeSet);
      storeSetStore.setStore(store);
      storeSetStore.setStartDate(storeStartDate);
      storeSetStore.setEndDate(storeEndDate);
      OBDal.getInstance().save(storeSetStore);
      count++;
    }
    OBDal.getInstance().flush();
    return count;
  }

}
