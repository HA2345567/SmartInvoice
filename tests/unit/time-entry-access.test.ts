import {it,expect} from 'bun:test';
import {isActorsTimeEntry} from '../../lib/time-entry-access';
it('only selects the signed-in tracker, with legacy null rows restricted to the owner',()=>{
 const cases:[{userId:string;trackedBy?:string|null},string|undefined,boolean][]=[
  [{userId:'owner',trackedBy:'editor-a'},'editor-a',true],
  [{userId:'owner',trackedBy:'editor-a'},'editor-b',false],
  [{userId:'owner',trackedBy:'editor-a'},'owner',false],
  [{userId:'owner',trackedBy:null},'owner',true],
  [{userId:'owner',trackedBy:null},'editor-a',false],
  [{userId:'owner'},'owner',true],
  [{userId:'owner'},'editor-b',false],
  [{userId:'owner',trackedBy:'editor-a'},undefined,false],
 ];
 for(const [entry,actor,expected] of cases)expect(isActorsTimeEntry(entry,actor)).toBe(expected);
});
