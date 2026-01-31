/*
 ************************************************************************************
 * Copyright (C) 2021 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

package org.openbravo.retail.posterminal.event;

import java.util.Date;

import javax.enterprise.event.Observes;

import org.apache.logging.log4j.LogManager;
import org.apache.logging.log4j.Logger;
import org.openbravo.base.model.Entity;
import org.openbravo.base.model.ModelProvider;
import org.openbravo.client.kernel.event.EntityDeleteEvent;
import org.openbravo.client.kernel.event.EntityNewEvent;
import org.openbravo.client.kernel.event.EntityPersistenceEventObserver;
import org.openbravo.client.kernel.event.EntityUpdateEvent;
import org.openbravo.model.common.plm.CharacteristicValueTrl;

public class CharacteristicValueTrlEventHandler extends EntityPersistenceEventObserver {
  private static Entity[] entities = {
      ModelProvider.getInstance().getEntity(CharacteristicValueTrl.ENTITY_NAME) };
  protected Logger logger = LogManager.getLogger();

  @Override
  protected Entity[] getObservedEntities() {
    return entities;
  }

  public void onUpdate(@Observes EntityUpdateEvent event) {
    if (!isValidEvent(event)) {
      return;
    }
    CharacteristicValueTrl characteristicValueTrl = (CharacteristicValueTrl) event
        .getTargetInstance();
    updateCharacteristicValue(characteristicValueTrl);
  }

  public void onSave(@Observes EntityNewEvent event) {
    if (!isValidEvent(event)) {
      return;
    }
    CharacteristicValueTrl characteristicValueTrl = (CharacteristicValueTrl) event
        .getTargetInstance();
    updateCharacteristicValue(characteristicValueTrl);
  }

  public void onDelete(@Observes EntityDeleteEvent event) {
    if (!isValidEvent(event)) {
      return;
    }
    CharacteristicValueTrl characteristicValueTrl = (CharacteristicValueTrl) event
        .getTargetInstance();
    updateCharacteristicValue(characteristicValueTrl);
  }

  private void updateCharacteristicValue(CharacteristicValueTrl characteristicValueTrl) {
    characteristicValueTrl.getCharacteristicValue().setUpdated(new Date());
  }
}
