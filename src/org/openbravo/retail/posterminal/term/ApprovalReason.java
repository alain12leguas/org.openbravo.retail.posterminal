/*
 ************************************************************************************
 * Copyright (C) 2015-2016 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */
package org.openbravo.retail.posterminal.term;

import java.util.Arrays;
import java.util.List;

import org.codehaus.jettison.json.JSONException;
import org.codehaus.jettison.json.JSONObject;
import org.openbravo.dal.core.OBContext;

public class ApprovalReason extends QueryTerminalProperty {

  @Override
  protected List<String> getQuery(JSONObject jsonsent) throws JSONException {
    String trlName = "r.name";
    if (OBContext.hasTranslationInstalled()) {
      trlName = "coalesce((select oar.name from OBPOS_Approval_Reason_Trl AS oar where oar.language='"
          + OBContext.getOBContext().getLanguage().getLanguage()
          + "'  and oar.approvalReason=r), r.name)";
    }
    return Arrays.asList(new String[] { "select r.id as id, r.searchKey as searchKey, " + trlName
        + " as name " + "from OBPOS_Approval_Reason r " //
        + "where $naturalOrgCriteria and $activeCriteria " //
        + "order by r.name asc" });
  }

  @Override
  protected boolean bypassPreferenceCheck() {
    return true;
  }

  @Override
  public String getProperty() {
    return "approvalReason";
  }

  @Override
  public boolean returnList() {
    return false;
  }
}
