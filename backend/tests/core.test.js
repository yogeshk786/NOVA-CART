import test from 'node:test';
import assert from 'node:assert/strict';
import * as XLSX from 'xlsx';
import { validateProductRow, parseSpreadsheetBuffer } from '../src/services/bulkUploadService.js';
import { calculateOrderTotal } from '../src/services/orderService.js';
import { isMeaninglessInput, handleChatMessage } from '../src/services/chatService.js';

test('validateProductRow accepts a valid product row', () => {
  const result = validateProductRow(
    {
      name: 'Test Laptop',
      price: 799.99,
      description: 'Fast laptop',
      category: 'Laptops',
      stock: 10,
      imageUrl: 'https://example.com/laptop.jpg',
    },
    2
  );

  assert.equal(result.valid, true);
  assert.equal(result.data.name, 'Test Laptop');
  assert.equal(result.data.price, 799.99);
  assert.equal(result.data.stock, 10);
});

test('validateProductRow rejects negative price and invalid URL', () => {
  const result = validateProductRow(
    {
      name: 'Bad Product',
      price: -5,
      description: 'Invalid',
      category: 'Misc',
      stock: 3,
      imageUrl: 'not-a-url',
    },
    3
  );

  assert.equal(result.valid, false);
  assert.match(result.error, /price must be a number greater than 0/);
  assert.match(result.error, /imageUrl must be a valid http\(s\) URL/);
});

test('parseSpreadsheetBuffer parses CSV buffer and validates required headers', () => {
  const csv = [
    'name,price,description,category,stock,imageUrl',
    'Mouse,25.5,Wireless mouse,Accessories,12,https://example.com/mouse.jpg',
  ].join('\n');

  const rows = parseSpreadsheetBuffer(Buffer.from(csv, 'utf8'));
  assert.equal(rows.length, 1);
  assert.equal(rows[0].name, 'Mouse');

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet([{ wrongHeader: 'value' }]);
  XLSX.utils.book_append_sheet(wb, ws, 'Sheet1');
  const badBuf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  assert.throws(() => parseSpreadsheetBuffer(badBuf), /Missing required columns/);
});

test('calculateOrderTotal computes exact rounded total', () => {
  const total = calculateOrderTotal([
    { price: 19.99, quantity: 2 },
    { price: 5.5, quantity: 3 },
  ]);
  assert.equal(total, 56.48);
});

test('isMeaninglessInput detects empty and gibberish inputs', () => {
  assert.equal(isMeaninglessInput(''), true);
  assert.equal(isMeaninglessInput('???'), true);
  assert.equal(isMeaninglessInput('Is AeroBook in stock?'), false);
});

test('handleChatMessage returns clarification for empty input', async () => {
  const res = await handleChatMessage({ message: '   ' });
  assert.equal(res.intent, 'unclear');
  assert.match(res.reply, /clarify/i);
});
