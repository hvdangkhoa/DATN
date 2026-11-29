/**
 * database.js
 * Quản lý Connection Pool kết nối Microsoft SQL Server.
 */

require('dotenv').config();
const sqlTedious = require('mssql');
let sqlMsnodesqlv8 = null;
try {
    sqlMsnodesqlv8 = require('mssql/msnodesqlv8');
} catch (e) {
    // msnodesqlv8 optional
}

const server = process.env.DB_SERVER || 'localhost';
const port = parseInt(process.env.DB_PORT, 10) || 1433;
const database = process.env.DB_NAME || 'FnbChainDB';
const user = process.env.DB_USER || 'sa';
const password = process.env.DB_PASSWORD || '123';
const encrypt = process.env.DB_ENCRYPT === 'true';
const trustServerCertificate = process.env.DB_TRUST_SERVER_CERTIFICATE !== 'false';

const tediousConfig = {
    user,
    password,
    server,
    port,
    database,
    options: {
        encrypt,
        trustServerCertificate,
        enableArithAbort: true,
    },
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000,
    },
    connectionTimeout: 5000,
    requestTimeout: 15000,
};

let activeSql = sqlMsnodesqlv8 || sqlTedious;
let pool = null;

async function connectDB() {
    if (pool) return pool;

    // Thử kết nối TCP tiêu chuẩn
    try {
        console.log(`[Database] Đang kết nối SQL Server qua TCP (${server}:${port})...`);
        activeSql = sqlTedious;
        pool = await sqlTedious.connect(tediousConfig);
        console.log(`[Database] Kết nối thành công SQL Server qua TCP port ${port} (Database: ${database})`);
        return pool;
    } catch (tcpErr) {
        console.warn(`[Database Cảnh báo] Kết nối TCP port ${port} không thành công. Chuyển sang kết nối cục bộ Windows Shared Memory / ODBC...`);

        if (sqlMsnodesqlv8) {
            try {
                activeSql = sqlMsnodesqlv8;
                const odbcConfig = {
                    connectionString: `Driver={ODBC Driver 18 for SQL Server};Server=${server};Database=${database};Uid=${user};Pwd=${password};TrustServerCertificate=yes;`,
                    pool: {
                        max: 10,
                        min: 0,
                        idleTimeoutMillis: 30000,
                    },
                };
                pool = await sqlMsnodesqlv8.connect(odbcConfig);
                console.log(`[Database] Kết nối thành công SQL Server qua ODBC Shared Memory (Database: ${database})`);
                return pool;
            } catch (odbcErr) {
                console.error(`[Database Lỗi] Kết nối ODBC thất bại:`, odbcErr.message);
                throw odbcErr;
            }
        } else {
            throw tcpErr;
        }
    }
}

function getPool() {
    if (!pool) {
        throw new Error('Database pool chưa được khởi tạo. Hãy gọi connectDB() trước.');
    }
    return pool;
}

function getSql() {
    return activeSql;
}

async function closeDB() {
    if (pool) {
        await pool.close();
        pool = null;
        console.log('[Database] Đã đóng kết nối SQL Server.');
    }
}

module.exports = {
    sql: activeSql,
    getSql,
    connectDB,
    getPool,
    closeDB,
    tediousConfig,
};
