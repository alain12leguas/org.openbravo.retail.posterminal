/*
 ************************************************************************************
 * Copyright (C) 2023 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

/*global enyo, Backbone, */

enyo.kind({
  name: 'OB.UI.ModalSpecialTaxScrollableHeader',
  kind: 'OB.UI.ScrollableTableHeader',
  classes: 'obUiModalSpecialTaxScrollableHeader',
  events: {
    onSearchAction: '',
    onClearAction: ''
  },
  handlers: {
    onSearchActionByKey: 'searchAction',
    onFiltered: 'searchAction'
  },
  components: [
    {
      classes: 'obUiFilterSelectorTableHeader',
      components: [
        {
          classes: 'obUiFilterSelectorTableHeader-container1-container1',
          components: [
            {
              classes:
                'obUiFilterSelectorTableHeader-filterInputs-entitySearchContainer',
              name: 'entitySearchContainer',
              components: [
                {
                  kind: 'OB.UI.FormElement',
                  name: 'formElementFilterText',
                  classes:
                    'obUiFormElement_dataEntry obUiFilterSelectorTableHeader-entitySearchContainer-formElementEntityFilterText',
                  coreElement: {
                    kind: 'OB.UI.SearchInputAutoFilter',
                    name: 'filterText',
                    minLengthToSearch: 2,
                    isFirstFocus: true,
                    skipAutoFilterPref: true,
                    i18nLabel: 'OBMOBC_LblSearchEllipsis',
                    classes:
                      'obUiFilterSelectorTableHeader-entitySearchContainer-entityFilterText'
                  }
                }
              ]
            },
            {
              classes:
                'obUiFilterSelectorTableHeader-container1-container1-container2',
              components: [
                {
                  kind: 'OB.UI.Button',
                  name: 'clearButton',
                  classes:
                    'obUiSearchClearButton obUiFilterSelectorTableHeader-container1-container1-container2-clearButton',
                  i18nLabel: 'OBMOBC_LblClear',
                  ontap: 'clearAction'
                }
              ]
            },
            {
              classes:
                'obUiFilterSelectorTableHeader-container1-container1-container3',
              components: [
                {
                  kind: 'OB.UI.Button',
                  name: 'searchButton',
                  isDefaultAction: false,
                  classes:
                    'obUiSearchLaunchButton obUiFilterSelectorTableHeader-container1-container1-container3-entitySearchBtn',
                  i18nLabel: 'OBMOBC_LblSearch',
                  ontap: 'searchAction'
                }
              ]
            }
          ]
        }
      ]
    }
  ],
  clearAction: function() {
    this.$.formElementFilterText.coreElement.setValue('');
    this.doClearAction();
  },
  searchAction: function() {
    this.doSearchAction({
      srName: this.$.formElementFilterText.coreElement.getValue()
    });
    return true;
  }
});

enyo.kind({
  name: 'OBPOS.UI.SpecialTaxSelector',
  kind: 'OB.UI.ModalSelector',
  classes: 'modalUiSpecialTax',
  i18nHeader: 'OBPOS_SelectSpecialTax',
  events: {
    onShowPopup: ''
  },
  executeOnShow: function() {
    this.inherited(arguments);
    this.$.body.$.specialTaxList.$.SpecialTaxListLines.$.theader.$.modalSpecialTaxScrollableHeader.searchAction();
    return true;
  },
  executeOnHide: function() {
    this.$.body.$.specialTaxList.$.SpecialTaxListLines.$.theader.$.modalSpecialTaxScrollableHeader.$.formElementFilterText.coreElement.setValue(
      ''
    );
  },
  body: {
    kind: 'OB.UI.SpecialTaxList'
  },
  init: function(model) {
    this.inherited(arguments);
    this.model = model;
    this.waterfall('onSetModel', {
      model: this.model
    });
  }
});

enyo.kind({
  name: 'OB.UI.SpecialTaxList',
  classes: 'row-fluid',
  handlers: {
    onSearchAction: 'searchAction',
    onClearAction: 'clearAction'
  },
  events: {
    onApplySpecialTax: ''
  },
  components: [
    {
      classes: 'span12',
      components: [
        {
          style: 'border-bottom: 1px solid #cccccc;',
          classes: 'row-fluid',
          components: [
            {
              classes: 'span12',
              components: [
                {
                  name: 'SpecialTaxListLines',
                  kind: 'OB.UI.ScrollableTable',
                  scrollAreaMaxHeight: '400px',
                  renderHeader: 'OB.UI.ModalSpecialTaxScrollableHeader',
                  renderLine: 'OB.UI.SpecialTaxListLine',
                  renderEmpty: 'OB.UI.RenderEmpty'
                }
              ]
            }
          ]
        }
      ]
    }
  ],
  specialTaxList: null,
  clearAction: function(inSender, inEvent) {
    this.specialTaxList.reset();
    return true;
  },
  searchAction: function(inSender, inEvent) {
    var me = this,
      filter;

    var specialTaxes = OB.Taxes.Pos.ruleImpls.filter(
      tax =>
        tax.isSpecialTax === true && new Date(tax.validFromDate) <= new Date()
    );

    if (inEvent && specialTaxes && specialTaxes.length > 0) {
      filter = inEvent.srName;
      if (filter && filter !== '') {
        specialTaxes = specialTaxes.filter(specialTax =>
          specialTax.name.includes(filter)
        );
      }
    }

    if (specialTaxes && specialTaxes.length > 0) {
      me.specialTaxList.reset(specialTaxes);
    } else {
      me.specialTaxList.reset();
    }

    return true;
  },
  init: function(model) {
    this.specialTaxList = new Backbone.Collection();
    this.$.SpecialTaxListLines.setCollection(this.specialTaxList);
    this.specialTaxList.on(
      'click',
      function(model) {
        this.doApplySpecialTax({
          specialTax: model,
          selectedLines: this.owner.owner.args.lines
        });
      },
      this
    );
  }
});

enyo.kind({
  name: 'OB.UI.SpecialTaxListLine',
  kind: 'OB.UI.SelectButton',
  components: [
    {
      name: 'line',
      style: 'line-height: 23px;',
      components: [
        {
          name: 'name'
        },
        {
          style: 'clear: both;'
        }
      ]
    }
  ],
  events: {
    onHideThisPopup: ''
  },
  tap: function() {
    this.inherited(arguments);
    this.doHideThisPopup();
  },
  create: function() {
    this.inherited(arguments);
    this.$.name.setContent(this.model.get('name'));
  }
});
