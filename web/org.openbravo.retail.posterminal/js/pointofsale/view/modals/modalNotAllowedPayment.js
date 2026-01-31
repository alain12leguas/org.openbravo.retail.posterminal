/*
 ************************************************************************************
 * Copyright (C) 2020 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

/*global enyo */

enyo.kind({
  kind: 'OB.UI.Modal',
  name: 'OB.UI.ModalNotAllowedPayment',
  classes: 'obUiModalNotAllowedPayment',
  i18nHeader: 'OBPOS_NotAllowedPaymentMethod',
  body: {
    components: [
      {
        classes: 'obUiModal-body-bodyMessage',
        name: 'bodyMessage'
      }
    ]
  },
  footer: {
    classes:
      'obUiModal-footer-mainButtons obUiNotAllowedPayment-body-container1',
    components: [
      {
        kind: 'OB.UI.ModalNotAllowedPaymentButtonOK',
        classes:
          'obUiModalChange-body-container1-obUiModalNotAllowedPaymentButtonOK'
      }
    ]
  },
  executeOnShow: function() {
    this.$.body.$.bodyMessage.setContent(this.args.message);
  },
  initComponents: function() {
    this.inherited(arguments);
  },

  actionOK: function(inSender, inEvent) {}
});

enyo.kind({
  name: 'OB.UI.ModalNotAllowedPaymentButtonOK',
  kind: 'OB.UI.ModalDialogButton',
  classes: 'obUiModalNotAllowedPaymentButtonOK',
  i18nContent: 'OBMOBC_LblOk',
  isDefaultAction: true,
  tap: function() {
    const keyboard = OB.MobileApp.view.$.containerWindow.getRoot().$.multiColumn
      .$.rightPanel.$.keyboard;
    keyboard.hasActivePayment = false;
    keyboard.lastStatus = '';
    keyboard.defaultcommand = '';
    keyboard.setStatus('');
    this.doHideThisPopup();
  }
});
