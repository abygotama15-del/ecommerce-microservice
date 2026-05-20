const pool = require("../config/db");


const ProductModel = {
  findById: async (id) => {
    const [rows] = await pool.execute(
      "SELECT * FROM products WHERE id = ?",
      [id]
    );
    return rows[0]; // <-- SANGAT PENTING: Harus pakai [0]
  },


 findById: async (id) => {
   const [rows] = await pool.execute("SELECT * FROM products WHERE id = ?", [
     id,
   ]);
   return rows[0];
 },


 update: async (id, name, imageUrl) => {
   const [result] = await pool.execute(
     "UPDATE products SET name = ?, image_url = ? WHERE id = ?",
     [name, imageUrl, id]
   );
   return result.affectedRows;
 },


 delete: async (id) => {
   const [result] = await pool.execute("DELETE FROM products WHERE id = ?", [
     id,
   ]);
   return result.affectedRows;
 },


 getAll: async () => {
   const [rows] = await pool.execute("SELECT * FROM products");
   return rows;
 },

 updateStock: async (id, stock) => {
    const [result] = await pool.execute(
      "UPDATE products SET stock = ? WHERE id = ?",
      [stock, id]
    );
    return result.affectedRows;
  }

};


module.exports = ProductModel;