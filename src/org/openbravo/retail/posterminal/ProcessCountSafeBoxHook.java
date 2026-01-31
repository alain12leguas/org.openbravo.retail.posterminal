package org.openbravo.retail.posterminal;

import org.codehaus.jettison.json.JSONObject;
import org.openbravo.model.financialmgmt.payment.FIN_FinaccTransaction;

public interface ProcessCountSafeBoxHook {
  public void exec(JSONObject jsonCountSafeBox, JSONObject jsonCurrentSafeBox, OBPOSSafeBox safeBox,
      OBPOSSafeBoxPaymentMethod paymentMethod, FIN_FinaccTransaction finAccPaymentTransaction,
      FIN_FinaccTransaction finAccDepositTransaction) throws Exception;
}
