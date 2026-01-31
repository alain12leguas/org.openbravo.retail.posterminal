/*
 ************************************************************************************
 * Copyright (C) 2023 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

/*global OB */

OB.UTIL.getRemoteAssortment = () => {
  return (
    OB.MobileApp.model.get('terminal').terminalType.obretcoRemoteProdlist ||
    OB.MobileApp.model.get('context').organization.obretcoRemoteProdlist
  );
};

OB.UTIL.findRemoteProduct = (service, remoteFilters) => {
  return new Promise((resolve, reject) => {
    var remoteAssortmentProcess = new OB.DS.Process(service);
    remoteAssortmentProcess.exec(
      {
        parameters: {
          terminalTime: OB.I18N.normalizeDate(new Date()),
          terminalTimeOffset: {
            value: new Date().getTimezoneOffset()
          },
          forceRemote: true
        },
        remoteAssortment: OB.UTIL.getRemoteAssortment(),
        remoteFilters
      },
      data => {
        if (data && data.exception) {
          //Show whatever error
          resolve(null);
        }
        if (data.length > 0) {
          resolve(new OB.Model.Product(data[0]));
        }
        resolve(null);
      },
      error => {
        resolve(null);
      },
      true
    );
  });
};
