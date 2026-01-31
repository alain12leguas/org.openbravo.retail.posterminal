/*
 ************************************************************************************
 * Copyright (C) 2015-2023 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */
package org.openbravo.retail.posterminal;

import java.util.Collections;
import java.util.List;

import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;
import org.hibernate.criterion.Restrictions;
import org.openbravo.dal.core.OBContext;
import org.openbravo.dal.service.OBCriteria;
import org.openbravo.dal.service.OBDal;
import org.openbravo.erpCommon.utility.OBMessageUtils;
import org.openbravo.scheduling.ProcessBundle;
import org.openbravo.scheduling.ProcessLogger;
import org.openbravo.service.db.DalBaseProcess;

/**
 * @author malsasua
 * 
 */
public class SyncAllErrorsWhileImporting extends DalBaseProcess {

  private static final Logger log = LogManager.getLogger();

  @Override
  protected void doExecute(ProcessBundle bundle) throws Exception {
    final ProcessLogger logger = bundle.getLogger();
    try {
      OBContext.setAdminMode(false);

      OBCriteria<OBPOSErrors> queryListErrors = OBDal.getInstance()
          .createCriteria(OBPOSErrors.class);
      queryListErrors.add(Restrictions.eq(OBPOSErrors.PROPERTY_ORDERSTATUS, "N"));
      queryListErrors.add(Restrictions.le(OBPOSErrors.PROPERTY_ATTEMPTS, 3L));
      queryListErrors.addOrderBy(OBPOSErrors.PROPERTY_CREATIONDATE, true);

      List<OBPOSErrors> listErrors = queryListErrors.list();
      Collections.sort(listErrors, new ErrorComparator());

      if (listErrors.isEmpty()) {
        logger.logln("No Records found for the SynchronizationProcess");
      }

      for (OBPOSErrors error : listErrors) {
        final boolean processed = POSUtils.processErrorEntry(error);
        if (processed) {
          logger.logln("Record has been synced successfully: " + error.getIdentifier());
        } else {
          logger.logln("Record has not been synced: " + error.getIdentifier());
        }

        // Update OBPOSErrors Attempts
        OBDal.getInstance().refresh(error);
        error.setAttempts(error.getAttempts() + 1);
        OBDal.getInstance().save(error);
        OBDal.getInstance().flush();
      }
      logger.logln(OBMessageUtils.messageBD("Success"));
    } catch (final Exception e) {
      logger.logln(OBMessageUtils.messageBD("Error"));
      log.error("Exception in SyncAllErrorsWhileImporting:" + e.getMessage(), e);
    } finally {
      OBContext.restorePreviousMode();
    }
  }
}
