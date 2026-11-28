import * as XLSX from 'xlsx';
import Product from '../models/Product.js';
import AppError from '../utils/AppError.js';

const REQUIRED_COLUMNS = ['name', 'price', 'description', 'category', 'stock', 'imageUrl'];

function normalizeRowKeys(rawRow) {
  const normalized = {};
  for (const [key, value] of Object.entries(rawRow)) {
    const cleanKey = String(key).trim();
    const matched = REQUIRED_COLUMNS.find((col) => col.toLowerCase() === cleanKey.toLowerCase());
    normalized[matched || cleanKey] = value;
  }
  return normalized;
}

export function validateProductRow(rawRow, rowNumber) {
  const row = normalizeRowKeys(rawRow);
  const errors = [];

  const name = typeof row.name === 'string' ? row.name.trim() : String(row.name ?? '').trim();
  const description =
    typeof row.description === 'string' ? row.description.trim() : String(row.description ?? '').trim();
  const category = typeof row.category === 'string' ? row.category.trim() : String(row.category ?? '').trim();
  const imageUrl = typeof row.imageUrl === 'string' ? row.imageUrl.trim() : String(row.imageUrl ?? '').trim();

  const price = Number(row.price);
  const stock = Number(row.stock);

  if (!name) errors.push('name is required');
  if (!description) errors.push('description is required');
  if (!category) errors.push('category is required');
  if (row.price === undefined || row.price === '' || Number.isNaN(price) || price <= 0) {
    errors.push('price must be a number greater than 0');
  }
  if (row.stock === undefined || row.stock === '' || Number.isNaN(stock) || !Number.isInteger(stock) || stock < 0) {
    errors.push('stock must be a non-negative integer');
  }
  if (!imageUrl || !/^https?:\/\/.+/i.test(imageUrl)) {
    errors.push('imageUrl must be a valid http(s) URL');
  }

  if (errors.length > 0) {
    return {
      valid: false,
      rowNumber,
      name: name || '(unnamed)',
      error: errors.join('; '),
    };
  }

  return {
    valid: true,
    rowNumber,
    data: {
      name,
      price,
      description,
      category,
      stock,
      imageUrl,
    },
  };
}

export function parseSpreadsheetBuffer(buffer) {
  const workbook = XLSX.read(buffer, { type: 'buffer' });
  const firstSheetName = workbook.SheetNames[0];
  if (!firstSheetName) {
    throw new AppError('The uploaded file contains no sheets.', 400);
  }

  const worksheet = workbook.Sheets[firstSheetName];
  const rows = XLSX.utils.sheet_to_json(worksheet, { defval: '' });

  if (!rows.length) {
    throw new AppError('The uploaded file is empty.', 400);
  }

  const headers = Object.keys(normalizeRowKeys(rows[0]));
  const missingColumns = REQUIRED_COLUMNS.filter((col) => !headers.includes(col));
  if (missingColumns.length > 0) {
    throw new AppError(
      `Missing required columns: ${missingColumns.join(', ')}. Expected: ${REQUIRED_COLUMNS.join(', ')}`,
      400
    );
  }

  return rows;
}

export async function processBulkUpload(fileBuffer) {
  const rows = parseSpreadsheetBuffer(fileBuffer);
  const results = [];
  const validEntries = [];

  rows.forEach((rawRow, index) => {
    // Spreadsheet row 1 is the header, so data starts at row 2.
    const rowNumber = index + 2;
    const validation = validateProductRow(rawRow, rowNumber);
    if (validation.valid) {
      validEntries.push({ rowNumber, data: validation.data });
    } else {
      results.push({
        row: rowNumber,
        name: validation.name,
        status: 'failed',
        error: validation.error,
      });
    }
  });

  let successCount = 0;
  let failureCount = results.length;

  // Insert valid entries individually or via ordered:false so partial DB failures do not block valid rows.
  if (validEntries.length > 0) {
    const docsToInsert = validEntries.map((entry) => entry.data);
    try {
      const inserted = await Product.insertMany(docsToInsert, { ordered: false });
      successCount = inserted.length;
      validEntries.forEach((entry, idx) => {
        results.push({
          row: entry.rowNumber,
          name: entry.data.name,
          status: 'success',
          productId: inserted[idx]?._id,
        });
      });
    } catch (bulkError) {
      const insertedDocs = bulkError.insertedDocs || [];
      successCount = insertedDocs.length;
      const writeErrors = bulkError.writeErrors || [];
      const failedIndexes = new Set(writeErrors.map((e) => e.index));

      validEntries.forEach((entry, idx) => {
        if (failedIndexes.has(idx)) {
          const writeErr = writeErrors.find((e) => e.index === idx);
          failureCount += 1;
          results.push({
            row: entry.rowNumber,
            name: entry.data.name,
            status: 'failed',
            error: writeErr?.errmsg || 'Database insertion failed',
          });
        } else {
          results.push({
            row: entry.rowNumber,
            name: entry.data.name,
            status: 'success',
          });
        }
      });
    }
  }

  results.sort((a, b) => a.row - b.row);

  return {
    totalRows: rows.length,
    successCount,
    failureCount,
    results,
  };
}
