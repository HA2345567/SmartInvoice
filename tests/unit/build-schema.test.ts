import {test,expect} from 'bun:test';
const {normalizeSchema}=require('../../scripts/build-schema.cjs');
test('build schema comparison tolerates alignment but preserves string content',()=>{
 expect(normalizeSchema('model User {\n name   String @default("A B")\n}')).toBe(normalizeSchema('model User {\n  name String   @default("A B")\n}'));
 expect(normalizeSchema('name String @default("A B")')).not.toBe(normalizeSchema('name String @default("AB")'));
 expect(normalizeSchema('amount Decimal')).not.toBe(normalizeSchema('amount String'));
});
