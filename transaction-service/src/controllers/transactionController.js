const { sendEvent } = require("../config/queue");
const CustomerModel = require("../models/customerModel");
const ProductModel = require("../models/productModel");
const TransactionModel = require("../models/transactionModel");

const TransactionController = {
  createTransaction: async (req, res) => {
    const { customerId, items } = req.body;

    if (!customerId || !items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ message: "Customer ID and transaction items are required" });
    }

    try {
      const customer = await CustomerModel.findById(customerId);
      if (!customer) {
        return res.status(404).json({ message: "Customer not found in Transaction DB" });
      }

      let totalAmount = 0;
      const processedItems = [];

      for (const item of items) {
        const product = await ProductModel.findById(item.productId);
        
        if (!product) {
          return res.status(404).json({ message: `Product with ID ${item.productId} not found` });
        }

        if (product.stock < item.quantity) {
          return res.status(400).json({
            message: `Not enough stock for product ${product.name}. Available: ${product.stock}`,
          });
        }

        totalAmount += product.price * item.quantity;
        processedItems.push({
          productId: product.id,
          quantity: item.quantity,
          pricePerItem: product.price,
        });

        sendEvent("UPDATE_PRODUCT_STOCK", {
          id: product.id,
          stock: product.stock - item.quantity,
        });
      }

      const transactionId = await TransactionModel.createTransaction(
        customerId,
        totalAmount,
        "pending"
      );

      for (const item of processedItems) {
        await TransactionModel.addTransactionItem(
          transactionId,
          item.productId,
          item.quantity,
          item.pricePerItem
        );
      }

      res.status(201).json({ message: "Transaction created successfully", transactionId });
    } catch (error) {
      console.error("Error creating transaction:", error.message);
      res.status(500).json({ message: "Error creating transaction", error: error.message });
    }
  },

  getTransactionById: async (req, res) => {
    const { id } = req.params;
    try {
      const transactionItems = await TransactionModel.findById(id);
      if (transactionItems.length === 0) {
        return res.status(404).json({ message: "Transaction not found" });
      }
      
      const itemsWithProductDetails = await Promise.all(
        transactionItems.map(async (item) => {
          try {
            const product = await ProductModel.findById(item.product_id);
            return {
              item_id: item.item_id,
              product_id: item.product_id,
              product_name: product ? product.name : "Unknown Product", 
              quantity: item.quantity,
              price_per_item: item.price_per_item,
            };
          } catch (productError) {
            console.warn(`Could not fetch product details for ID ${item.product_id}:`, productError.message);
            return {
              item_id: item.item_id,
              product_id: item.product_id,
              product_name: "Product Not Found / Service Error",
              quantity: item.quantity,
              price_per_item: item.price_per_item,
            };
          }
        })
      );

      const transaction = {
        id: transactionItems[0].id,
        customer_id: transactionItems[0].customer_id,
        total_amount: transactionItems[0].total_amount,
        status: transactionItems[0].status,
        transaction_date: transactionItems[0].transaction_date,
        items: itemsWithProductDetails,
      };

      res.status(200).json(transaction);
    } catch (error) {
      console.error("Error getting transaction by ID:", error.message);
      res.status(500).json({ message: "Error getting transaction", error: error.message });
    }
  },

  getTransactionsByCustomerId: async (req, res) => {
    const { customerId } = req.params;
    try {
      const transactionItems = await TransactionModel.findByCustomerId(customerId);
      if (transactionItems.length === 0) {
        return res.status(404).json({ message: "No transactions found for this customer" });
      }

      const transactionsMap = new Map();
      const productDetailPromises = [];

      transactionItems.forEach((item) => {
        if (!transactionsMap.has(item.id)) {
          transactionsMap.set(item.id, {
            id: item.id,
            customer_id: item.customer_id,
            total_amount: item.total_amount,
            status: item.status,
            transaction_date: item.transaction_date,
            items: [],
          });
        }
        
        productDetailPromises.push(
          (async () => {
            try {
              const product = await ProductModel.findById(item.product_id);
              return {
                item_id: item.item_id,
                product_id: item.product_id,
                product_name: product ? product.name : "Unknown Product",
                quantity: item.quantity,
                price_per_item: item.price_per_item,
              };
            } catch (productError) {
              console.warn(`Could not fetch product details for ID ${item.product_id}:`, productError.message);
              return {
                item_id: item.item_id,
                product_id: item.product_id,
                product_name: "Product Not Found / Service Error",
                quantity: item.quantity,
                price_per_item: item.price_per_item,
              };
            }
          })()
        );
      });

      const resolvedProductDetails = await Promise.all(productDetailPromises);

      let detailIndex = 0;
      transactionItems.forEach((item) => {
        const transaction = transactionsMap.get(item.id);
        if (transaction) {
          transaction.items.push(resolvedProductDetails[detailIndex]);
        }
        detailIndex++;
      });

      res.status(200).json(Array.from(transactionsMap.values()));
    } catch (error) {
      console.error("Error getting transactions by customer ID:", error.message);
      res.status(500).json({ message: "Error getting transactions", error: error.message });
    }
  },

  updateTransactionStatus: async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;
    if (!status || !["pending", "completed", "cancelled"].includes(status)) {
      return res.status(400).json({ message: "Invalid status provided" });
    }
    try {
      const affectedRows = await TransactionModel.updateStatus(id, status);
      if (affectedRows === 0) {
        return res.status(404).json({ message: "Transaction not found or no changes made" });
      }
      res.status(200).json({ message: "Transaction status updated successfully" });
    } catch (error) {
      console.error("Error updating transaction status:", error);
      res.status(500).json({ message: "Error updating transaction status" });
    }
  },

  deleteTransaction: async (req, res) => {
    const { id } = req.params;
    try {
      const affectedRows = await TransactionModel.delete(id);
      if (affectedRows === 0) {
        return res.status(404).json({ message: "Transaction not found" });
      }
      res.status(200).json({ message: "Transaction deleted successfully" });
    } catch (error) {
      console.error("Error deleting transaction:", error);
      res.status(500).json({ message: "Error deleting transaction" });
    }
  },

  getAllTransactions: async (req, res) => {
    try {
      const transactionItems = await TransactionModel.getAll();
      if (transactionItems.length === 0) {
        return res.status(200).json([]); 
      }

      const transactionsMap = new Map();
      const productDetailPromises = []; 

      transactionItems.forEach((item) => {
        if (!transactionsMap.has(item.id)) {
          transactionsMap.set(item.id, {
            id: item.id,
            customer_id: item.customer_id,
            total_amount: item.total_amount,
            status: item.status,
            transaction_date: item.transaction_date,
            items: [],
          });
        }
        
        productDetailPromises.push(
          (async () => {
            try {
              const product = await ProductModel.findById(item.product_id);
              return {
                item_id: item.item_id,
                product_id: item.product_id,
                product_name: product ? product.name : "Unknown Product",
                quantity: item.quantity,
                price_per_item: item.price_per_item,
              };
            } catch (productError) {
              console.warn(`Could not fetch product details for ID ${item.product_id}:`, productError.message);
              return {
                item_id: item.item_id,
                product_id: item.product_id,
                product_name: "Product Not Found / Service Error",
                quantity: item.quantity,
                price_per_item: item.price_per_item,
              };
            }
          })()
        );
      });

      const resolvedProductDetails = await Promise.all(productDetailPromises);

      let detailIndex = 0;
      transactionItems.forEach((item) => {
        const transaction = transactionsMap.get(item.id);
        if (transaction) {
          transaction.items.push(resolvedProductDetails[detailIndex]);
        }
        detailIndex++;
      });

      res.status(200).json(Array.from(transactionsMap.values()));
    } catch (error) {
      console.error("Error getting all transactions:", error.message);
      res.status(500).json({
        message: "Error getting all transactions",
        error: error.message,
      });
    }
  },
};

module.exports = TransactionController;