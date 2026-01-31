/*
 ************************************************************************************
 * Copyright (C) 2024 Openbravo S.L.U.
 * Licensed under the Openbravo Commercial License version 1.0
 * You may obtain a copy of the License at http://www.openbravo.com/legal/obcl.html
 * or in the legal folder of this module distribution.
 ************************************************************************************
 */

(function() {
  OB = window.OB || {};
  OB.viewOrders = function() {
    OB.Dal.query(
      OB.Model.Order,
      'select * from c_order order by c_order_id',
      [],
      orderCol => {
        if (!orderCol || orderCol.size() === 0) {
          // eslint-disable-next-line no-console
          console.log('No orders');
          return;
        }
        let num = 1;
        orderCol.forEach(order => {
          // eslint-disable-next-line no-console
          console.log(
            'orderNum:' +
              num++ +
              ' orderId: ' +
              order.get('id') +
              ' total: ' +
              order.get('gross') +
              ' paid:' +
              order.get('payment')
          );
        });
      }
    );
  };

  OB.viewOrderJSON = function(lnum) {
    if (!lnum) {
      // eslint-disable-next-line no-console
      console.log('You need to specify an order num');
      return;
    }
    OB.Dal.query(
      OB.Model.Order,
      'select * from c_order order by c_order_id',
      [],
      orderCol => {
        let num = 1;
        let theOrder;
        let orderNum = 1;
        orderCol.forEach(order => {
          if (num === lnum) {
            theOrder = order;
            orderNum = num;
          }
          num++;
        });
        if (!theOrder) {
          // eslint-disable-next-line no-console
          console.log('Order not found');
        } else {
          // eslint-disable-next-line no-console
          console.log(
            'orderNum:' +
              orderNum +
              ' orderId: ' +
              theOrder.get('id') +
              ' json: ' +
              theOrder.get('json')
          );
        }
      }
    );
  };

  OB.deleteOrder = function(lnum) {
    if (!lnum) {
      // eslint-disable-next-line no-console
      console.log('You need to specify an order num');
      return;
    }
    OB.Dal.query(
      OB.Model.Order,
      'select * from c_order order by c_order_id',
      [],
      orderCol => {
        let num = 1;
        let theOrder;
        orderCol.forEach(order => {
          if (num === lnum) {
            theOrder = order;
          }
          num++;
        });
        if (!theOrder) {
          // eslint-disable-next-line no-console
          console.log('Order not found');
        } else {
          OB.Dal.remove(theOrder, null, orderCol => {
            // eslint-disable-next-line no-console
            console.log('Order deleted successfully');
          });
        }
      }
    );
  };

  OB.viewMessages = function() {
    OB.Dal.query(OB.Model.Message, 'select * from message', [], messageCol => {
      if (!messageCol || messageCol.size() === 0) {
        // eslint-disable-next-line no-console
        console.log('No messages');
        return;
      }
      let num = 1;
      messageCol.forEach(message => {
        // eslint-disable-next-line no-console
        console.log(
          'MessageNum:' +
            num++ +
            ' message: ' +
            message.get('id') +
            ' status:' +
            message.get('status') +
            ' json: ' +
            message.get('messageObj')
        );
      });
    });
  };

  OB.viewFailedMessages = function() {
    OB.Dal.query(
      OB.Model.Message,
      'select * from message order by time',
      [],
      messageCol => {
        if (!messageCol || messageCol.size() === 0) {
          // eslint-disable-next-line no-console
          console.log('No messages');
          return;
        }
        let num = 1;
        messageCol.forEach(message => {
          if (message.get('status') === 'failure') {
            // eslint-disable-next-line no-console
            console.log(
              'MessageNum:' +
                num +
                ' message: ' +
                message.get('id') +
                ' json: ' +
                message.get('messageObj')
            );
          }
          num++;
        });
      }
    );
  };

  OB.deleteMessage = function(lnum) {
    if (!lnum) {
      // eslint-disable-next-line no-console
      console.log('You need to specify an message num');
      return;
    }
    OB.Dal.query(
      OB.Model.Message,
      'select * from message order by time',
      [],
      messageCol => {
        let num = 1;
        let theMessage;
        messageCol.forEach(message => {
          if (num === lnum) {
            theMessage = message;
          }
          num++;
        });
        if (!theMessage) {
          // eslint-disable-next-line no-console
          console.log('Message not found');
        } else {
          OB.Dal.remove(theMessage, null, orderCol => {
            // eslint-disable-next-line no-console
            console.log('Message deleted successfully');
          });
        }
      }
    );
  };
})();
