/**
 * menu.service.js
 * Quản lý danh mục, món ăn, giá bán chi nhánh và thẻ gợi ý
 */

const { getPool, sql } = require('../config/database');

// =================== DANH MỤC ===================
async function getCategories() {
    const pool = getPool();
    const result = await pool.request().query(`
        SELECT CategoryId, CategoryName, Description, DisplayOrder, IsActive
        FROM dbo.Categories
        WHERE IsActive = 1
        ORDER BY DisplayOrder ASC;
    `);
    return result.recordset;
}

async function createCategory({ categoryName, description, displayOrder }) {
    const pool = getPool();
    const result = await pool.request()
        .input('CategoryName', sql.NVarChar(100), categoryName)
        .input('Description', sql.NVarChar(500), description || null)
        .input('DisplayOrder', sql.Int, displayOrder || 0)
        .query(`
            INSERT INTO dbo.Categories (CategoryName, Description, DisplayOrder, IsActive)
            OUTPUT INSERTED.*
            VALUES (@CategoryName, @Description, @DisplayOrder, 1);
        `);
    return result.recordset[0];
}

async function updateCategory(id, { categoryName, description, displayOrder, isActive }) {
    const pool = getPool();
    const result = await pool.request()
        .input('CategoryId', sql.Int, id)
        .input('CategoryName', sql.NVarChar(100), categoryName || null)
        .input('Description', sql.NVarChar(500), description || null)
        .input('DisplayOrder', sql.Int, displayOrder !== undefined ? displayOrder : null)
        .input('IsActive', sql.Bit, isActive !== undefined ? (isActive ? 1 : 0) : null)
        .query(`
            UPDATE dbo.Categories
            SET 
                CategoryName = ISNULL(@CategoryName, CategoryName),
                Description = ISNULL(@Description, Description),
                DisplayOrder = ISNULL(@DisplayOrder, DisplayOrder),
                IsActive = ISNULL(@IsActive, IsActive)
            OUTPUT INSERTED.*
            WHERE CategoryId = @CategoryId;
        `);
    return result.recordset[0];
}

// =================== MÓN ĂN ===================
async function getMenuItems({ branchId = 1, categoryId, isVegetarian, maxSpicyLevel, search, limit = 50 }) {
    const pool = getPool();
    let query = `
        SELECT 
            bmi.BranchId,
            b.BranchName,
            m.ItemId,
            m.CategoryId,
            c.CategoryName,
            m.ItemName,
            m.Description,
            m.ImageUrl,
            m.BasePrice,
            bmi.PriceOverride,
            ISNULL(bmi.PriceOverride, m.BasePrice) AS EffectivePrice,
            bmi.IsAvailable,
            m.IsVegetarian,
            m.SpicyLevel,
            m.Calories,
            m.PrepTimeMinutes
        FROM dbo.MenuItems m
        INNER JOIN dbo.Categories c ON m.CategoryId = c.CategoryId
        INNER JOIN dbo.BranchMenuItems bmi ON m.ItemId = bmi.ItemId
        INNER JOIN dbo.Branches b ON bmi.BranchId = b.BranchId
        WHERE m.IsActive = 1 AND c.IsActive = 1 AND b.IsActive = 1
          AND bmi.BranchId = @BranchId
    `;

    const req = pool.request();
    req.input('BranchId', sql.Int, parseInt(branchId, 10));

    if (categoryId) {
        query += ` AND m.CategoryId = @CategoryId`;
        req.input('CategoryId', sql.Int, parseInt(categoryId, 10));
    }

    if (isVegetarian !== undefined && isVegetarian !== null && isVegetarian !== '') {
        query += ` AND m.IsVegetarian = @IsVegetarian`;
        req.input('IsVegetarian', sql.Bit, isVegetarian === 'true' || isVegetarian === true || isVegetarian === 1 ? 1 : 0);
    }

    if (maxSpicyLevel !== undefined && maxSpicyLevel !== null && maxSpicyLevel !== '') {
        query += ` AND m.SpicyLevel <= @MaxSpicyLevel`;
        req.input('MaxSpicyLevel', sql.TinyInt, parseInt(maxSpicyLevel, 10));
    }

    if (search) {
        query += ` AND (m.ItemName LIKE @Search OR m.Description LIKE @Search)`;
        req.input('Search', sql.NVarChar(100), `%${search.trim()}%`);
    }

    query += ` ORDER BY m.CategoryId ASC, m.ItemId ASC;`;

    const result = await req.query(query);
    return result.recordset;
}

async function getMenuItemById(itemId, branchId = 1) {
    const pool = getPool();
    const result = await pool.request()
        .input('ItemId', sql.Int, itemId)
        .input('BranchId', sql.Int, branchId)
        .query(`
            SELECT 
                bmi.BranchId,
                b.BranchName,
                m.ItemId,
                m.CategoryId,
                c.CategoryName,
                m.ItemName,
                m.Description,
                m.ImageUrl,
                m.BasePrice,
                bmi.PriceOverride,
                ISNULL(bmi.PriceOverride, m.BasePrice) AS EffectivePrice,
                bmi.IsAvailable,
                m.IsVegetarian,
                m.SpicyLevel,
                m.Calories,
                m.PrepTimeMinutes
            FROM dbo.MenuItems m
            INNER JOIN dbo.Categories c ON m.CategoryId = c.CategoryId
            LEFT JOIN dbo.BranchMenuItems bmi ON m.ItemId = bmi.ItemId AND bmi.BranchId = @BranchId
            LEFT JOIN dbo.Branches b ON bmi.BranchId = b.BranchId
            WHERE m.ItemId = @ItemId AND m.IsActive = 1;
        `);

    const item = result.recordset[0];
    if (!item) return null;

    // Lấy thêm danh sách Tags của món
    const tagsRes = await pool.request()
        .input('ItemId', sql.Int, itemId)
        .query(`
            SELECT t.TagId, t.TagName
            FROM dbo.MenuItemTags mit
            INNER JOIN dbo.Tags t ON mit.TagId = t.TagId
            WHERE mit.ItemId = @ItemId;
        `);
    item.tags = tagsRes.recordset;

    return item;
}

async function createMenuItem(data) {
    const { categoryId, itemName, description, imageUrl, basePrice, calories, spicyLevel, isVegetarian, prepTimeMinutes, tagIds } = data;
    const pool = getPool();

    const insertRes = await pool.request()
        .input('CategoryId', sql.Int, categoryId)
        .input('ItemName', sql.NVarChar(150), itemName)
        .input('Description', sql.NVarChar(500), description || null)
        .input('ImageUrl', sql.NVarChar(500), imageUrl || null)
        .input('BasePrice', sql.Decimal(18, 0), basePrice)
        .input('Calories', sql.Int, calories || null)
        .input('SpicyLevel', sql.TinyInt, spicyLevel || 0)
        .input('IsVegetarian', sql.Bit, isVegetarian ? 1 : 0)
        .input('PrepTimeMinutes', sql.Int, prepTimeMinutes || 15)
        .query(`
            INSERT INTO dbo.MenuItems (CategoryId, ItemName, Description, ImageUrl, BasePrice, Calories, SpicyLevel, IsVegetarian, PrepTimeMinutes, IsActive)
            OUTPUT INSERTED.*
            VALUES (@CategoryId, @ItemName, @Description, @ImageUrl, @BasePrice, @Calories, @SpicyLevel, @IsVegetarian, @PrepTimeMinutes, 1);
        `);

    const newItem = insertRes.recordset[0];

    // Nạp món mới vào toàn bộ 3 chi nhánh
    await pool.request()
        .input('ItemId', sql.Int, newItem.ItemId)
        .query(`
            INSERT INTO dbo.BranchMenuItems (BranchId, ItemId, IsAvailable, PriceOverride)
            SELECT BranchId, @ItemId, 1, NULL FROM dbo.Branches;
        `);

    // Gắn Tags nếu có
    if (tagIds && Array.isArray(tagIds)) {
        for (const tagId of tagIds) {
            await pool.request()
                .input('ItemId', sql.Int, newItem.ItemId)
                .input('TagId', sql.Int, tagId)
                .query(`INSERT INTO dbo.MenuItemTags (ItemId, TagId) VALUES (@ItemId, @TagId);`);
        }
    }

    return newItem;
}

async function updateMenuItem(id, data) {
    const { categoryId, itemName, description, imageUrl, basePrice, calories, spicyLevel, isVegetarian, prepTimeMinutes, isActive } = data;
    const pool = getPool();

    await pool.request()
        .input('ItemId', sql.Int, id)
        .input('CategoryId', sql.Int, categoryId || null)
        .input('ItemName', sql.NVarChar(150), itemName || null)
        .input('Description', sql.NVarChar(500), description || null)
        .input('ImageUrl', sql.NVarChar(500), imageUrl || null)
        .input('BasePrice', sql.Decimal(18, 0), basePrice || null)
        .input('Calories', sql.Int, calories || null)
        .input('SpicyLevel', sql.TinyInt, spicyLevel !== undefined ? spicyLevel : null)
        .input('IsVegetarian', sql.Bit, isVegetarian !== undefined ? (isVegetarian ? 1 : 0) : null)
        .input('PrepTimeMinutes', sql.Int, prepTimeMinutes || null)
        .input('IsActive', sql.Bit, isActive !== undefined ? (isActive ? 1 : 0) : null)
        .query(`
            UPDATE dbo.MenuItems
            SET 
                CategoryId = ISNULL(@CategoryId, CategoryId),
                ItemName = ISNULL(@ItemName, ItemName),
                Description = ISNULL(@Description, Description),
                ImageUrl = ISNULL(@ImageUrl, ImageUrl),
                BasePrice = ISNULL(@BasePrice, BasePrice),
                Calories = ISNULL(@Calories, Calories),
                SpicyLevel = ISNULL(@SpicyLevel, SpicyLevel),
                IsVegetarian = ISNULL(@IsVegetarian, IsVegetarian),
                PrepTimeMinutes = ISNULL(@PrepTimeMinutes, PrepTimeMinutes),
                IsActive = ISNULL(@IsActive, IsActive),
                UpdatedAt = SYSDATETIME()
            WHERE ItemId = @ItemId;
        `);

    return getMenuItemById(id);
}

// Cập nhật giá bán riêng hoặc bật/tắt món tại từng chi nhánh
async function updateBranchMenuItem(branchId, itemId, { isAvailable, priceOverride }) {
    const pool = getPool();
    await pool.request()
        .input('BranchId', sql.Int, branchId)
        .input('ItemId', sql.Int, itemId)
        .input('IsAvailable', sql.Bit, isAvailable !== undefined ? (isAvailable ? 1 : 0) : null)
        .input('PriceOverride', sql.Decimal(18, 0), priceOverride !== undefined ? priceOverride : null)
        .query(`
            UPDATE dbo.BranchMenuItems
            SET 
                IsAvailable = ISNULL(@IsAvailable, IsAvailable),
                PriceOverride = @PriceOverride
            WHERE BranchId = @BranchId AND ItemId = @ItemId;
        `);
    return getMenuItemById(itemId, branchId);
}

async function getPopularItems(limit = 10) {
    const pool = getPool();
    const result = await pool.request()
        .input('Limit', sql.Int, limit)
        .query(`
            SELECT TOP (@Limit)
                ItemId,
                ItemName,
                CategoryName,
                BasePrice,
                TotalOrdersCount,
                TotalQuantitySold,
                TotalRevenue,
                QuantitySoldLast30Days
            FROM dbo.vw_MenuItemPopularity
            ORDER BY TotalQuantitySold DESC;
        `);
    return result.recordset;
}

async function getTags() {
    const pool = getPool();
    const result = await pool.request().query(`SELECT TagId, TagName FROM dbo.Tags ORDER BY TagId;`);
    return result.recordset;
}

module.exports = {
    getCategories,
    createCategory,
    updateCategory,
    getMenuItems,
    getMenuItemById,
    createMenuItem,
    updateMenuItem,
    updateBranchMenuItem,
    getPopularItems,
    getTags,
};
