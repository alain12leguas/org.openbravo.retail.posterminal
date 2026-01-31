/*
 ************************************************************************************
 * Copyright (C) 2015-2022 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

package org.openbravo.retail.posterminal;

import java.math.BigDecimal;

import javax.enterprise.context.ApplicationScoped;

import org.codehaus.jettison.json.JSONArray;
import org.codehaus.jettison.json.JSONException;
import org.openbravo.base.exception.OBException;
import org.openbravo.client.kernel.ComponentProvider.Qualifier;
import org.openbravo.mobile.core.process.HQLCriteriaProcess;

@ApplicationScoped
@Qualifier("Services_Filter")
public class ServicesHQLCriteria extends HQLCriteriaProcess {

  @Override
  public String getHQLFilter(String params) {
    try {
      JSONArray paramsArray = new JSONArray(params);
      BigDecimal totalAmountSelected = new BigDecimal(paramsArray.getString(5));
      BigDecimal minimumSelected = new BigDecimal(paramsArray.getString(6));
      BigDecimal maximumSelected = new BigDecimal(paramsArray.getString(7));
      return " (product.productType = 'S' and product.linkedToProduct = 'Y' and "
          + "((product.includedProducts = 'Y' and not exists (select 1 from ServiceProduct sp where product.id = sp.product.id and sp.relatedProduct.id = '$1' )) "
          + "or (product.includedProducts = 'N' and exists (select 1 from ServiceProduct sp where product.id = sp.product.id and sp.relatedProduct.id = '$1' )) "
          + "or product.includedProducts is null) "
          + "and ((product.includedProductCategories = 'Y' and not exists (select 1 from ServiceProductCategory spc where product.id = spc.product.id and spc.productCategory.id =  '$2' )) "
          + "or (product.includedProductCategories = 'N' and exists (select 1 from ServiceProductCategory spc where product.id = spc.product.id and spc.productCategory.id = '$2' )) "
          + "or product.includedProductCategories is null) " //
          + getWhereClauseForServiceProductCharacteristics() //
          + "and product.id not in ('$5') and (product.ispricerulebased = 'N' or exists " //
          + "(select 1" //
          + "     from ServicePriceRuleVersion sprv" //
          + "     where sprv.product.id = product.id" //
          + "     and sprv.validFromDate =" //
          + "             (select max(sprv2.validFromDate)" //
          + "             from ServicePriceRuleVersion sprv2" //
          + "             left join sprv2.relatedProduct rp" //
          + "             left join sprv2.relatedProductCategory rpc" //
          + "             where sprv2.product.id = product.id" //
          + "             and sprv2.validFromDate <= now()" //
          + "             and sprv2.active = true"
          + "             and ((product.includedProducts = 'Y' and product.includedProductCategories = 'Y') " //
          + "                  OR (product.includedProducts = 'Y' and  product.includedProductCategories is null) " //
          + "                  OR (product.includedProducts is null and  product.includedProductCategories = 'Y') " //
          + "                  OR (product.includedProducts = 'N' and (rp is null OR rp.relatedProduct.id = '$1')) " //
          + "                  OR (product.includedProductCategories = 'N' and (rpc is null OR rpc.productCategory.id = '$2')) " //
          + "))" //
          + "     and" //
          + "            ((product.quantityRule = 'UQ'" //
          + "             and" //
          + "                  (sprv.obposMinimum is null" //
          + "                  or sprv.obposMinimum <= " + totalAmountSelected + ")"//
          + "             and" //
          + "			       (sprv.obposMaximum is null" //
          + "                  or sprv.obposMaximum >= " + totalAmountSelected + "))" //
          + "             or" //
          + "            (product.quantityRule = 'PP'" //
          + "             and" //
          + "                  (sprv.obposMinimum is null" //
          + "                  or sprv.obposMinimum <= " + minimumSelected + ")"//
          + "             and" //
          + "			       (sprv.obposMaximum is null" //
          + "                  or sprv.obposMaximum >= " + maximumSelected + ")))" //
          + "      and sprv.active = true))" //
          + ")"; //
    } catch (JSONException e) {
      throw new OBException(e);
    }
  }

  private static String getWhereClauseForServiceProductCharacteristics() {
    return getWhereClauseForServiceIncludedProductCharacteristics()
        + getWhereClauseForServiceExcludedProductCharacteristics();
  }

  private static String getWhereClauseForServiceIncludedProductCharacteristics() {
    //@formatter:off
    return "   and " +
        "  (" + //
        "    (product.productIncCharSel = 'N' and exists (" + //
        "      select 1" + //
        "        from Characteristic c" + //
        "          join c.serviceIncludedCharacteristicsList sch" + //
        "          join c.productCharacteristicValueList pcv" + //
        "       where  pcv.product.id = '$1'" + //
        "         and sch.$activeCriteria and sch.product.id = product.id" + //
        "         and pcv.characteristicValue.id = sch.chValue.id)" + //
        "    )" + //
        "    or" + //
        "    (product.productIncCharSel = 'A' and ((" + //
        "       select count(1)" + //
        "         from Characteristic c" + //
        "           join c.serviceIncludedCharacteristicsList sch" + //
        "           join c.productCharacteristicValueList pcv" + //
        "        where  pcv.product.id = '$1'" + //
        "          and sch.$activeCriteria and sch.product.id = product.id" + //
        "          and pcv.characteristicValue.id = sch.chValue.id)" + //
        "       = (" +
        "       select count(1)" + //
        "         from ServiceIncludedCharacteristics sch" + //
        "        where  sch.product.id = product.id and sch.$activeCriteria))" + //
        "    )" +
        "    or (product.productIncCharSel = 'Y' or product.productIncCharSel is NULL)" + //
        "  )";
     //@formatter:on
  }

  private static String getWhereClauseForServiceExcludedProductCharacteristics() {
    //@formatter:off
    return "   and " +
        "  (" + //
        "    (product.productExcCharSel = 'N' and not exists (" + //
        "      select 1" + //
        "        from Characteristic c" + //
        "          join c.serviceExcludedCharacteristicsList sch" + //
        "          join c.productCharacteristicValueList pcv" + //
        "       where  pcv.product.id = '$1'" + //
        "         and sch.product.id = product.id" + //
        "         and pcv.characteristicValue.id = sch.chValue.id)" + //
        "    )" + //
        "    or" + //
        "    (product.productExcCharSel = 'A' and ((" + //
        "       select count(1)" + //
        "         from Characteristic c" + //
        "           join c.serviceExcludedCharacteristicsList sch" + //
        "           join c.productCharacteristicValueList pcv" + //
        "        where  pcv.product.id = '$1'" + //
        "          and sch.product.id = product.id" + //
        "          and pcv.characteristicValue.id = sch.chValue.id)" + //
        "       != (" +
        "       select count(1)" + //
        "         from ServiceExcludedCharacteristics sch" + //
        "        where  sch.product.id = product.id ))" + //
        "    )" +
        "    or (product.productExcCharSel is NULL)" + //
        "  )";
     //@formatter:on
  }
}
