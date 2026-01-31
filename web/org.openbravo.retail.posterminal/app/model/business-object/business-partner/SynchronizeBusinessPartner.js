/*
 ************************************************************************************
 * Copyright (C) 2020 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

/**
 * @fileoverview defines the action that fires the synchronization of a new business partner
 * @author Carlos Aristu <carlos.aristu@openbravo.com>
 */

OB.App.StateAPI.Global.registerAction(
  'synchronizeBusinessPartner',
  (state, payload) => {
    const newState = { ...state };
    function validateAndTrim(updatedBpartner) {
      const trimmedBpartner = {};
      Object.entries(updatedBpartner).forEach(([key, value]) => {
        if (typeof value === 'string') {
          trimmedBpartner[key] = value.trim();
        } else {
          trimmedBpartner[key] = value;
        }
      });
      return trimmedBpartner;
    }
    const newPayload = validateAndTrim(payload);
    const data = {
      modelName: 'BusinessPartner',
      service: 'org.openbravo.retail.posterminal.CustomerLoader',
      newObject: newPayload
    };

    const messages = OB.App.State.Messages.Utils.createMasterdataMessages(data);
    newState.Messages = [...newState.Messages, ...messages];

    return newState;
  }
);

OB.App.StateAPI.Global.registerAction(
  'saveBusinessPartner',
  (state, payload) => {
    const newState = { ...state };

    // set the new object's ID property if not already present
    const newObject = { id: OB.App.UUID.generate(), ...payload };
    const localMsg = OB.App.State.Messages.Utils.createNewMessage(
      'BusinessPartner',
      '',
      newObject,
      { type: 'masterdata', forceLocalSave: true }
    );

    newState.Messages = [...newState.Messages, localMsg];
    return newState;
  }
);
