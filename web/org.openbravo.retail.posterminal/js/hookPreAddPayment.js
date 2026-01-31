/*
 ************************************************************************************
 * Copyright (C) 2020 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

/*global enyo*/
(function() {
  OB.UTIL.HookManager.registerHook('OBPOS_preAddPayment', function(
    args,
    callbacks
  ) {
    let addLogTicket82705 = m => {
      if (OB.MobileApp.model.hasPermission('OBPOS_IncLogGhostReceipt', true)) {
        OB.info('[ticket82705] - ' + m);
      }
      return;
    };

    addLogTicket82705('WebPOS hook 1');
    var cancelPaymentAddition = true;
    var callback = function() {
      addLogTicket82705('WebPOS hook 5');
      OB.UTIL.HookManager.callbackExecutor(args, callbacks);
      return;
    };
    var showDialog = function(paymentToAdd, paymentMethod) {
      OB.MobileApp.view.$.containerWindow.getRoot().doShowPopup({
        popup: 'modalComment',
        args: {
          name: paymentMethod.commentPaymentMethodLabel
            ? paymentMethod.commentPaymentMethodLabel
            : OB.I18N.getLabel('OBPOS_PMCommentMsg') +
              ' ' +
              args.paymentToAdd.get('name'),
          comment:
            paymentToAdd.get('comment') !== undefined
              ? paymentToAdd.get('comment')
              : '',
          action: function(comment, popup) {
            paymentToAdd.set('comment', comment);
            cancelPaymentAddition = false;
            popup.hide();
          },
          cancelAction: function() {
            if (cancelPaymentAddition) {
              args.cancellation = true;
            }
            callback();
          }
        }
      });
    };
    var payment =
      OB.MobileApp.model.paymentnames[args.paymentToAdd.get('kind')];

    if (args.receipt.has('multiOrdersList')) {
      const businessPartnersAndDocumentNos = args.receipt
        .get('multiOrdersList')
        .map(order => {
          return {
            bpId: order.get('bp').get('id'),
            documentNo: order.get('documentNo')
          };
        });
      args.cancellation = !OB.UTIL.verifyIfPaymentAndBusinessPartnerAreAllowed(
        payment,
        businessPartnersAndDocumentNos,
        true
      );
      if (args.cancellation) {
        callback();
      }
    } else if (args.receipt.get('bp')) {
      args.cancellation = !OB.UTIL.verifyIfPaymentAndBusinessPartnerAreAllowed(
        payment,
        args.receipt.get('bp').get('id'),
        false
      );

      if (args.cancellation) {
        callback();
      }
    }

    addLogTicket82705('WebPOS hook 3');
    if (payment.paymentMethod.commentmandatory) {
      addLogTicket82705('WebPOS hook 4');
      var paymentToAdd;
      if (args.payments.length > 0) {
        paymentToAdd = args.payments.models.find(function(p) {
          return p.get('kind') === args.paymentToAdd.get('kind');
        });
      }
      if (!paymentToAdd) {
        paymentToAdd = args.paymentToAdd;
      }
      if (
        OB.UTIL.isNullOrUndefined(paymentToAdd.get('comment')) ||
        _.isEmpty(paymentToAdd.get('comment'))
      ) {
        showDialog(paymentToAdd, payment.paymentMethod);
      } else {
        callback();
      }
    } else {
      callback();
    }
  });
})();

enyo.kind({
  kind: 'OB.UI.Modal',
  name: 'OB.UI.ModalComment',
  i18nHeader: 'OBPOS_PMCommentTitle',
  bodyContent: {
    components: [
      {
        name: 'msg',
        content: ''
      },
      {
        kind: 'OB.UI.FormElement',
        name: 'formElementComment',
        classes:
          'obUiFormElement_dataFilter obUiModalProductAttributes-body-formElementValueAttribute',
        coreElement: {
          kind: 'OB.UI.FormElement.Input',
          attributes: {
            maxlength: 255
          },
          selectOnFocus: true,
          isFirstFocus: true,
          i18nLabel: 'OBPOS_PMCommentLbl'
        }
      }
    ]
  },
  bodyButtons: {
    components: [
      {
        kind: 'OB.UI.ModalDialogButton',
        name: 'commentCancelButton',
        i18nContent: 'OBPOS_Cancel',
        classes: 'obUiCancelDialogButton',
        tap: function() {
          this.doHideThisPopup();
        }
      },
      {
        kind: 'OB.UI.ModalDialogButton',
        name: 'commentApplyButton',
        i18nContent: 'OBPOS_LblApplyButton',
        isDefaultAction: true,
        tap: function() {
          var comment = this.owner.owner.$.body.$.formElementComment.coreElement.getValue();
          if (comment) {
            var popup = this.owner.owner;
            popup.args.action(comment, popup);
          } else {
            OB.UTIL.showError(this.owner.owner.$.body.$.msg.content);
          }
        }
      }
    ]
  },
  executeOnShow: function() {
    this.$.body.$.msg.setContent(this.args.name);
    this.$.body.$.formElementComment.coreElement.setValue(this.args.comment);
  },
  executeOnHide: function() {
    this.args.cancelAction();
  }
});
OB.UI.WindowView.registerPopup('OB.OBPOSPointOfSale.UI.PointOfSale', {
  kind: 'OB.UI.ModalComment',
  name: 'modalComment'
});
