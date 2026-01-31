/*
 ************************************************************************************
 * Copyright (C) 2019 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */
(function() {
  OB.DQMController = OB.DQMController || {};

  OB.DQMController.Suggest = 'SUGGEST';
  OB.DQMController.Validate = 'VALIDATE';
  OB.DQMController.OnSuggestSelected = 'ONSELECTED';

  OB.DQMController.providers = {};

  OB.DQMController.registerProvider = function(providerClass) {
    OB.DQMController.providers[
      providerClass.getImplementorSearchKey()
    ] = providerClass;
  };

  // eslint-disable-next-line consistent-return
  OB.DQMController.getProviderForField = (property, type) => {
    const selectedConfiguredProvider = OB.MobileApp.model
      .get('dataQualityProviders')
      .find(configuredProviders => {
        const provider =
          OB.DQMController.providers[configuredProviders.dataQualityProvider];
        let selected;
        if (provider) {
          if (type === OB.DQMController.Suggest) {
            selected = provider.getSuggestedFields
              ? provider.getSuggestedFields().includes(property)
              : null;
          } else if (type === OB.DQMController.Validate) {
            selected = provider.getValidatedFields
              ? provider.getValidatedFields().includes(property)
              : null;
          } else if (type === OB.DQMController.OnSuggestSelected) {
            selected = provider.getOnSuggestSelectedFields
              ? provider.getOnSuggestSelectedFields().includes(property)
              : null;
          }
          return selected;
        }
        return false;
      });
    if (selectedConfiguredProvider) {
      return OB.DQMController.providers[
        selectedConfiguredProvider.dataQualityProvider
      ];
    }
  };
})();
