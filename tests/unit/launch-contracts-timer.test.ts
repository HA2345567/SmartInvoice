import {it,expect} from 'bun:test';
import {startTimerSchema} from '../../lib/time-entry-validation';
it('rejects malformed timer bodies before any database operations',()=>{
 for(const input of [null,[],{},'timer',{projectId:{}},{projectId:12},{projectId:' '},{projectId:'project',taskId:{}},{projectId:'project',description:false},{projectId:'project',hourlyRate:true},{projectId:'project',hourlyRate:null},{projectId:'project',hourlyRate:''},{projectId:'project',hourlyRate:-1},{projectId:'project',hourlyRate:'Infinity'},{projectId:'project',hourlyRate:1e10}])expect(startTimerSchema.safeParse(input).success).toBe(false);
});
it('normalizes valid timer data without accepting user-supplied ownership',()=>{
 expect(startTimerSchema.parse({projectId:' project ',taskId:'',description:' work ',hourlyRate:'125.50',userId:'foreign',trackedBy:'foreign'})).toEqual({projectId:'project',taskId:null,description:'work',hourlyRate:125.5});
 expect(startTimerSchema.parse({projectId:'project'}).hourlyRate).toBe(0);
});
