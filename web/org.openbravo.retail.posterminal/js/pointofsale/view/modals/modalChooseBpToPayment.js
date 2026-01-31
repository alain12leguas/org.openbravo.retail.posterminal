/*
 ************************************************************************************
 * Copyright (C) 2020-2022 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

/*global OB, enyo */

enyo.kind({
  kind: 'OB.UI.Modal',
  name: 'OB.UI.ModalChooseBpToPayment',
  classes: 'obUiModalChooseBpToPayment',
  hideCloseButton: true,
  closeOnEscKey: false,
  autoDismiss: false,
  events: {
    onShowPopup: ''
  },
  i18nHeader: 'OBPOS_PaymentNotAllowedForAnonymous',
  footer: {
    classes:
      'obUiModal-footer-mainButtons obUiModalChooseBpToPayment-body-container1',
    components: [
      {
        kind: 'OB.UI.ModalChooseBpToPaymentButtonCancel',
        classes:
          'obUiModalChooseBpToPayment-body-container1-obUiModalChooseBpToPaymentButtonCancel'
      },
      {
        kind: 'OB.UI.ModalChooseBpToPaymentButton',
        classes:
          'obUiModalChooseBpToPayment-body-container1-obUiModalChooseBpToPaymentButton'
      }
    ]
  },
  initComponents: function() {
    this.inherited(arguments);
  },

  chooseBp: function() {
    this.doShowPopup({
      popup: OB.UTIL.modalCustomer(),
      args: {
        presetCustomerId: OB.MobileApp.model.receipt.get('bp').id,
        target: 'order',
        clean: true,
        navigationPath: [],
        cleanFilters: true
      }
    });
  }
});

enyo.kind({
  name: 'OB.UI.ModalChooseBpToPaymentButton',
  kind: 'OB.UI.ModalDialogButton',
  classes: 'obUiModalChooseBpToPaymentButton',
  i18nContent: 'OBPOS_ChooseBusinessPartner',
  isDefaultAction: true,
  tap: function(inSender) {
    if (inSender) {
      this.owner.owner.chooseBp();
      this.doHideThisPopup();
    }
  }
});

enyo.kind({
  name: 'OB.UI.ModalChooseBpToPaymentButtonCancel',
  kind: 'OB.UI.ModalDialogButton',
  classes: 'obUiModalChooseBpToPaymentButtonCancel',
  i18nContent: 'OBMOBC_LblCancel',
  tap: function() {
    if (this.owner.owner.args.cancelAction) {
      this.owner.owner.args.cancelAction();
    } else {
      // Select the default payment method
      // and execute hooks for the payment selection
      OB.MobileApp.view.$.containerWindow
        .getRoot()
        .$.multiColumn.$.leftToolbar.$.leftToolbar.$.toolbar.$.btnTotalToPay.tap();
    }
    this.doHideThisPopup();
  }
});
