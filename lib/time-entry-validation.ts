import {z} from 'zod';

const id=z.string().trim().min(1).max(128);
export const startTimerSchema=z.object({
 projectId:id,
 taskId:z.preprocess(value=>value===''?null:value,id.nullable().optional()),
 description:z.string().trim().max(5000).nullable().optional(),
 hourlyRate:z.preprocess(value=>typeof value==='string'&&value.trim()!==''?Number(value):value,z.number().finite().min(0).max(1_000_000_000)).optional().default(0),
});
