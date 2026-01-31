/*
 ************************************************************************************
 * Copyright (C) 2020 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

/*global OB, enyo */

enyo.kind({
  kind: 'OB.UI.Modal',
  name: 'OB.UI.CashMgmtModalComment',
  i18nHeader: 'OBPOS_CashMgmtComment',
  hideCloseButton: true,
  closeOnEscKey: false,
  autoDismiss: false,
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
          handlers: {
            oninput: 'checktLength'
          },
          checktLength: (inSender, inEvent) => {
            const reason = inSender.getValue();
            if (reason.length > 0) {
              inSender.owner.owner.owner.owner.$.bodyButtons.$.commentApplyButton.setDisabled(
                false
              );
            } else {
              inSender.owner.owner.owner.owner.$.bodyButtons.$.commentApplyButton.setDisabled(
                true
              );
            }
          },
          attributes: {
            maxlength: 255
          },
          selectOnFocus: true,
          isFirstFocus: true,
          i18nLabel: 'OBPOS_PMCommentLbl',
          oninput: 'inputChange'
        }
      }
    ]
  },
  bodyButtons: {
    components: [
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
            OB.UTIL.showError(OB.I18N.getLabel('OBPOS_MandatoryComment'));
          }
        }
      }
    ]
  },
  executeOnShow: function() {
    this.$.body.$.msg.setContent(
      OB.I18N.getLabel('OBPOS_CashManagementCommentBodyMsg')
    );
    this.$.body.$.formElementComment.coreElement.setValue('');
    this.$.bodyButtons.$.commentApplyButton.setDisabled(true);
  }
});

OB.UI.WindowView.registerPopup('OB.OBPOSCashMgmt.UI.CashManagement', {
  kind: 'OB.UI.CashMgmtModalComment',
  name: 'cashMgmtModalComment'
});
