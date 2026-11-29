/**
 * cart.service.js
 * Quản lý giỏ hàng người dùng
 */

const { getPool, sql } = require('../config/database');

async function getOrCreateCart(userId) {
    const pool = getPool();
    let cartRes = await pool.request()
        .input('UserId', sql.Int, userId)
        .query(`SELECT CartId, UserId, BranchId, UpdatedAt FROM dbo.Carts WHERE UserId = @UserId;`);

    let cart = cartRes.recordset[0];
    if (!cart) {
        const createRes = await pool.request()
            .input('UserId', sql.Int, userId)
            .query(`
                INSERT INTO dbo.Carts (UserId, BranchId)
                OUTPUT INSERTED.*
                VALUES (@UserId, 1);
            `);
        cart = createRes.recordset[0];
    }
    return cart;
}

async function getCart(userId) {
    const pool = getPool();
    const cart = await getOrCreateCart(userId);

    const itemsRes = await pool.request()
        .input('CartId', sql.Int, cart.CartId)
        .input('BranchId', sql.Int, cart.BranchId || 1)
        .query(`
            SELECT 
                ci.CartItemId,
                ci.CartId,
                ci.ItemId,
                ci.Quantity,
                ci.Note,
                m.ItemName,
                m.ImageUrl,
                m.BasePrice,
                ISNULL(bmi.PriceOverride, m.BasePrice) AS EffectivePrice,
                (ISNULL(bmi.PriceOverride, m.BasePrice) * ci.Quantity) AS LineTotal,
                ISNULL(bmi.IsAvailable, 1) AS IsAvailable
            FROM dbo.CartItems ci
            INNER JOIN dbo.MenuItems m ON ci.ItemId = m.ItemId
            LEFT JOIN dbo.BranchMenuItems bmi ON m.ItemId = bmi.ItemId AND bmi.BranchId = @BranchId
            WHERE ci.CartId = @CartId;
        `);

    const items = itemsRes.recordset;
    const subtotal = items.reduce((sum, item) => sum + (Number(item.LineTotal) || 0), 0);
    const totalItems = items.reduce((sum, item) => sum + item.Quantity, 0);

    return {
        cartId: cart.CartId,
        branchId: cart.BranchId,
        items,
        totalItems,
        subtotal,
    };
}

async function addToCart(userId, { branchId, itemId, quantity = 1, note }) {
    const pool = getPool();
    const cart = await getOrCreateCart(userId);

    // Nếu khách đổi chi nhánh, cập nhật BranchId cho Cart
    if (branchId && cart.BranchId !== branchId) {
        await pool.request()
            .input('CartId', sql.Int, cart.CartId)
            .input('BranchId', sql.Int, branchId)
            .query(`UPDATE dbo.Carts SET BranchId = @BranchId, UpdatedAt = SYSDATETIME() WHERE CartId = @CartId;`);
    }

    // Kiểm tra món đã có trong giỏ chưa
    const existingRes = await pool.request()
        .input('CartId', sql.Int, cart.CartId)
        .input('ItemId', sql.Int, itemId)
        .query(`SELECT CartItemId, Quantity FROM dbo.CartItems WHERE CartId = @CartId AND ItemId = @ItemId;`);

    if (existingRes.recordset.length > 0) {
        const item = existingRes.recordset[0];
        const newQty = item.Quantity + quantity;
        await pool.request()
            .input('CartItemId', sql.Int, item.CartItemId)
            .input('Quantity', sql.Int, newQty)
            .input('Note', sql.NVarChar(255), note || null)
            .query(`
                UPDATE dbo.CartItems 
                SET Quantity = @Quantity, Note = ISNULL(@Note, Note)
                WHERE CartItemId = @CartItemId;
            `);
    } else {
        await pool.request()
            .input('CartId', sql.Int, cart.CartId)
            .input('ItemId', sql.Int, itemId)
            .input('Quantity', sql.Int, quantity)
            .input('Note', sql.NVarChar(255), note || null)
            .query(`
                INSERT INTO dbo.CartItems (CartId, ItemId, Quantity, Note)
                VALUES (@CartId, @ItemId, @Quantity, @Note);
            `);
    }

    return getCart(userId);
}

async function updateCartItem(userId, cartItemId, { quantity, note }) {
    const pool = getPool();
    const cart = await getOrCreateCart(userId);

    if (quantity <= 0) {
        await removeCartItem(userId, cartItemId);
    } else {
        await pool.request()
            .input('CartItemId', sql.Int, cartItemId)
            .input('CartId', sql.Int, cart.CartId)
            .input('Quantity', sql.Int, quantity)
            .input('Note', sql.NVarChar(255), note || null)
            .query(`
                UPDATE dbo.CartItems 
                SET Quantity = @Quantity, Note = ISNULL(@Note, Note)
                WHERE CartItemId = @CartItemId AND CartId = @CartId;
            `);
    }

    return getCart(userId);
}

async function removeCartItem(userId, cartItemId) {
    const pool = getPool();
    const cart = await getOrCreateCart(userId);
    await pool.request()
        .input('CartItemId', sql.Int, cartItemId)
        .input('CartId', sql.Int, cart.CartId)
        .query(`DELETE FROM dbo.CartItems WHERE CartItemId = @CartItemId AND CartId = @CartId;`);
    return getCart(userId);
}

async function clearCart(userId) {
    const pool = getPool();
    const cart = await getOrCreateCart(userId);
    await pool.request()
        .input('CartId', sql.Int, cart.CartId)
        .query(`DELETE FROM dbo.CartItems WHERE CartId = @CartId;`);
    return getCart(userId);
}

module.exports = {
    getCart,
    addToCart,
    updateCartItem,
    removeCartItem,
    clearCart,
};
