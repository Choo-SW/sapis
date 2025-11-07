// UTF-8 Byte Validator
// "테스트"의 올바른 UTF-8 바이트
const correctBytes = Buffer.from('테스트', 'utf8');
console.log('올바른 "테스트" UTF-8 바이트:');
console.log(Array.from(correctBytes).map(b => '0x' + b.toString(16).toUpperCase()).join(' '));
console.log('Hex:', correctBytes.toString('hex').toUpperCase());

// 로그에서 본 바이트
const logBytes = Buffer.from([-19, -123, -116, -20, -118, -92, -19, -118, -72].map(b => b & 0xFF));
console.log('\n로그에서 확인된 바이트:');
console.log(Array.from(logBytes).map(b => '0x' + b.toString(16).toUpperCase()).join(' '));
console.log('Hex:', logBytes.toString('hex').toUpperCase());

console.log('\n바이트 일치:', correctBytes.equals(logBytes) ? '✅ YES' : '❌ NO');
console.log('변환:', logBytes.toString('utf8'));
