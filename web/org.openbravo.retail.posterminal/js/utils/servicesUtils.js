/*
 ************************************************************************************
 * Copyright (C) 2020-2023 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

/*global OB */
OB.UTIL.servicesFilter = async function(
  criteria,
  productId,
  productCategory,
  productList,
  productCategoryList
) {
  async function relatedServicesProduct(productId, productList) {
    let criteriaServiceProduct = new OB.App.Class.Criteria();
    if (productList && productList.length > 0) {
      criteriaServiceProduct.criterion('relatedProduct', productList, 'in');
    } else if (productId) {
      criteriaServiceProduct.criterion('relatedProduct', productId);
    }
    try {
      let serviceProduct = await OB.App.MasterdataModels.ServiceProduct.find(
        criteriaServiceProduct.build()
      );
      return serviceProduct.map(c => c.service);
    } catch (error) {
      OB.UTIL.showError(error);
    }
  }
  async function relatedServicesProductCategory(
    productCategory,
    productCategoryList
  ) {
    let criteriaServiceProductCategory = new OB.App.Class.Criteria();
    if (productCategoryList && productCategoryList.length > 0) {
      criteriaServiceProductCategory.criterion(
        'relatedCategory',
        productCategoryList,
        'in'
      );
    } else if (productCategory) {
      criteriaServiceProductCategory.criterion(
        'relatedCategory',
        productCategory
      );
    }
    try {
      let ServiceProductCategory = await OB.App.MasterdataModels.ServiceProductCategory.find(
        criteriaServiceProductCategory.build()
      );
      return ServiceProductCategory.map(c => c.service);
    } catch (error) {
      OB.UTIL.showError(error);
    }
  }

  let relatedServicesProductIds = await relatedServicesProduct(
    productId,
    productList
  );
  let relatedServicesProductCategoryIds = await relatedServicesProductCategory(
    productCategory,
    productCategoryList
  );

  criteria.criterion('productType', 'S');
  criteria.criterion('isLinkedToProduct', true);

  let relatedServicesProductCriteria = new OB.App.Class.Criteria();

  relatedServicesProductCriteria
    .multiCriterion(
      [
        new OB.App.Class.Criterion('includeProducts', false),
        new OB.App.Class.Criterion('id', relatedServicesProductIds, 'in')
      ],
      'and'
    )
    .multiCriterion(
      [
        new OB.App.Class.Criterion('includeProducts', true),
        new OB.App.Class.Criterion('id', relatedServicesProductIds, 'notin')
      ],
      'and'
    )
    .criterion('includeProducts', null)
    .operator('or');
  criteria.innerCriteria(relatedServicesProductCriteria);

  let relatedServicesProductCategoryCriteria = new OB.App.Class.Criteria();

  relatedServicesProductCategoryCriteria
    .multiCriterion(
      [
        new OB.App.Class.Criterion('includeProductCategories', false),
        new OB.App.Class.Criterion(
          'id',
          relatedServicesProductCategoryIds,
          'in'
        )
      ],
      'and'
    )
    .multiCriterion(
      [
        new OB.App.Class.Criterion('includeProductCategories', true),
        new OB.App.Class.Criterion(
          'id',
          relatedServicesProductCategoryIds,
          'notin'
        )
      ],
      'and'
    )
    .criterion('includeProductCategories', null)
    .operator('or');
  criteria.innerCriteria(relatedServicesProductCategoryCriteria);
  return criteria;
};

OB.UTIL.servicesFilterWithProductCharacteristics = async function(
  criteria,
  productId,
  productCategory,
  productCharacteristics,
  productList,
  productCategoryList
) {
  criteria = await OB.UTIL.servicesFilter(
    criteria,
    productId,
    productCategory,
    productList,
    productCategoryList
  );

  async function relatedServicesCharacteristics(productChars) {
    function isApplicable(
      productChars,
      serviceInclusionChars,
      serviceExclusionChars,
      inclusionType,
      exclusionType
    ) {
      let applicable = true;
      let elementFound = true;
      let elementFoundExcludeCh = true;
      let lineCount = 0;
      let lineCountExclCharacteristics = 0;

      const filterPromIncludeCh = serviceInclusionChars;
      const filterPromExcludeCh = serviceExclusionChars;
      let map = new Map();

      filterPromIncludeCh.forEach(item => {
        if (map.get(item.relatedCharacteristic)) {
          map
            .get(item.relatedCharacteristic)
            .push(item.relatedCharacteristicValue);
        } else {
          const chValues = [];
          chValues.push(item.relatedCharacteristicValue);
          map.set(item.relatedCharacteristic, chValues);
        }
      });

      map.forEach((chValues, characteristic) => {
        if (productChars) {
          let found;
          chValues.forEach(chValue => {
            found =
              found ||
              productChars.find(prodProdChar => {
                return (
                  prodProdChar.characteristic === characteristic &&
                  prodProdChar.characteristicValue === chValue
                );
              });
          });

          if (!found) {
            elementFound = false;
          } else {
            lineCount += 1;
          }
        } else {
          elementFound = false;
        }
      });

      map = new Map();
      filterPromExcludeCh.forEach(item => {
        if (map.get(item.relatedCharacteristic)) {
          map
            .get(item.relatedCharacteristic)
            .push(item.relatedCharacteristicValue);
        } else {
          const chValues = [];
          chValues.push(item.relatedCharacteristicValue);
          map.set(item.relatedCharacteristic, chValues);
        }
      });
      map.forEach((chValues, characteristic) => {
        if (productChars) {
          let found;
          chValues.forEach(chValue => {
            found =
              found ||
              productChars.find(prodProdChar => {
                return (
                  prodProdChar.characteristic === characteristic &&
                  prodProdChar.characteristicValue === chValue
                );
              });
          });

          if (!found) {
            elementFoundExcludeCh = false;
          } else {
            lineCountExclCharacteristics += 1;
          }
        } else {
          elementFoundExcludeCh = false;
        }
      });

      let applicableIncl =
        (inclusionType === 'N' && lineCount > 0) ||
        (inclusionType === 'A' && elementFound) ||
        inclusionType === 'Y';
      let applicableExc =
        (exclusionType === 'A' && !elementFoundExcludeCh) ||
        filterPromExcludeCh.length === 0 ||
        (exclusionType === 'N' && lineCountExclCharacteristics === 0);

      applicable = applicableIncl && applicableExc;

      let invalid =
        (!applicableExc && exclusionType === null) ||
        (!applicableIncl && inclusionType === null);

      return { apply: applicable, valid: !invalid };
    }

    try {
      let criteria = new OB.App.Class.Criteria()
        .limit(50000)
        .orderBy('service', 'asc');
      let serviceIncludedCharacteristics = await OB.App.MasterdataModels.ServiceIncludedCharacteristics.find(
        criteria.build()
      );
      let serviceExcludedCharacteristics = await OB.App.MasterdataModels.ServiceExcludedCharacteristics.find(
        criteria.build()
      );
      let inclusionMap = new Map();
      serviceIncludedCharacteristics.forEach(serviceCh => {
        if (inclusionMap.get(serviceCh.service)) {
          inclusionMap.get(serviceCh.service).push(serviceCh);
        } else {
          const chValues = [];
          chValues.push(serviceCh);
          inclusionMap.set(serviceCh.service, chValues);
        }
      });
      let exclusionMap = new Map();
      serviceExcludedCharacteristics.forEach(serviceCh => {
        if (exclusionMap.get(serviceCh.service)) {
          exclusionMap.get(serviceCh.service).push(serviceCh);
        } else {
          const chValues = [];
          chValues.push(serviceCh);
          exclusionMap.set(serviceCh.service, chValues);
        }
      });
      let result = [];
      let excludeResult = [];
      for (const [service, serviceInclusionChars] of inclusionMap) {
        const serviceProduct = await OB.App.MasterdataModels.Product.withId(
          service
        );
        if (serviceProduct) {
          let serviceExclusionChars = exclusionMap.get(service) || [];
          if (serviceExclusionChars.length > 0) {
            exclusionMap.delete(service);
          }

          let apply = isApplicable(
            productChars,
            serviceInclusionChars,
            serviceExclusionChars,
            serviceProduct.includeProductCharacteristicValues,
            serviceProduct.excludeProductCharacteristicValues
          );

          if (apply.apply) {
            result.push(service);
          } else {
            if (apply.valid) {
              excludeResult.push(service);
            }
          }
        }
      }
      for (const [service, serviceExclusionChars] of exclusionMap) {
        const serviceProduct = await OB.App.MasterdataModels.Product.withId(
          service
        );
        if (serviceProduct) {
          let apply = isApplicable(
            productChars,
            [],
            serviceExclusionChars,
            serviceProduct.includeProductCharacteristicValues,
            serviceProduct.excludeProductCharacteristicValues
          );

          if (serviceProduct && apply.apply) {
            result.push(service);
          } else {
            if (apply.valid) {
              excludeResult.push(service);
            }
          }
        }
      }
      return { includeIds: result, excludedIds: excludeResult };
    } catch (error) {
      OB.UTIL.showError(error);
    }
  }

  let charsCriteria = new OB.App.Class.Criteria();
  if (productCharacteristics) {
    let relatedServicesCharacteristicsIds = await relatedServicesCharacteristics(
      productCharacteristics
    );
    if (relatedServicesCharacteristicsIds.includeIds.length > 0) {
      charsCriteria
        .criterion('id', relatedServicesCharacteristicsIds.includeIds, 'in')
        .operator('or');
      criteria.innerCriteria(charsCriteria);
    } else {
      if (relatedServicesCharacteristicsIds.excludedIds.length > 0) {
        charsCriteria
          .criterion(
            'id',
            relatedServicesCharacteristicsIds.excludedIds,
            'notin'
          )
          .operator('and');
        criteria.innerCriteria(charsCriteria);
      }
    }
  } else if (
    (!productList || productList.length === 0) &&
    (!productCategoryList || productCategoryList.length === 0)
  ) {
    charsCriteria.criterion('id', [], 'in').operator('and');
    criteria.innerCriteria(charsCriteria);
  }
  return criteria;
};
