/*
 ************************************************************************************
 * Copyright (C) 2012-2020 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */
package org.openbravo.retail.posterminal.process;

import java.util.Map;

import org.apache.commons.lang.ArrayUtils;
import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;
import org.codehaus.jettison.json.JSONArray;
import org.codehaus.jettison.json.JSONException;
import org.codehaus.jettison.json.JSONObject;
import org.openbravo.client.application.process.BaseProcessActionHandler;
import org.openbravo.dal.core.OBContext;
import org.openbravo.dal.service.OBDal;
import org.openbravo.erpCommon.utility.OBMessageUtils;
import org.openbravo.model.common.enterprise.Organization;
import org.openbravo.retail.posterminal.OBPOSApplications;

public class UnlinkDeviceActionHandler extends BaseProcessActionHandler {
  public static final Logger log = LogManager.getLogger();

  @Override
  protected JSONObject doExecute(Map<String, Object> parameters, String content) {
    JSONObject selectedObject = null;
    String terminalId = null;
    JSONObject result = new JSONObject();
    JSONArray actions = new JSONArray();
    JSONObject msg = new JSONObject();
    JSONObject showMsgInView = new JSONObject();
    String previousCacheSessionId = null;
    try {
      selectedObject = new JSONObject(content);
      terminalId = selectedObject.getString("inpobposApplicationsId");

      OBPOSApplications terminal = OBDal.getInstance().get(OBPOSApplications.class, terminalId);

      boolean terminalOrganizationIsReadable = organizationIsReadable(terminal.getOrganization());
      if (terminalOrganizationIsReadable) {
        OBContext.setAdminMode(false);
      }
      try {
        terminal.setLinked(false);
        previousCacheSessionId = terminal.getCurrentCacheSession();
        terminal.setCurrentCacheSession(null);
        OBDal.getInstance().save(terminal);
        OBDal.getInstance().getConnection().commit();
        log.info("[TermAuth] Terminal " + terminal.getIdentifier() + " (" + previousCacheSessionId
            + ") has been unlinked by user " + OBContext.getOBContext().getUser().getIdentifier());
        msg.put("msgType", "success");
        msg.put("msgTitle", OBMessageUtils.messageBD("OBPOS_UnlinkDeviceSuccessTitle"));
        msg.put("msgText", OBMessageUtils.messageBD("OBPOS_UnlinkDeviceSuccessMsg"));
        showMsgInView.put("showMsgInView", msg);
        actions.put(showMsgInView);
        result.put("responseActions", actions);
      } finally {
        if (terminalOrganizationIsReadable) {
          OBContext.restorePreviousMode();
        }
      }

    } catch (Exception e) {
      try {
        msg.put("msgType", "error");
        msg.put("msgTitle", OBMessageUtils.messageBD("OBPOS_UnlinkDeviceErrorTitle"));
        msg.put("msgText", OBMessageUtils.messageBD("OBPOS_UnlinkDeviceErrorMsg"));
        showMsgInView.put("showMsgInView", msg);
        actions.put(showMsgInView);
        result.put("responseActions", actions);
        log.error("[termAuth] An error happened trying to unlink terminal " + terminalId
            + " by user " + OBContext.getOBContext().getUser().getIdentifier());
        return result;
      } catch (JSONException e1) {
        // won't happen
      }
    }
    return result;
  }

  private boolean organizationIsReadable(Organization terminalOrganization) {
    return ArrayUtils.contains(OBContext.getOBContext().getReadableOrganizations(),
        terminalOrganization.getId());
  }
}
