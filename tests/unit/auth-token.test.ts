import {it,expect} from 'bun:test';
import jwt from 'jsonwebtoken';
import {AuthService} from '../../lib/auth';
it('requires signed HS256 tokens with a string owner and finite future expiry',()=>{
 const original=process.env.JWT_SECRET;process.env.JWT_SECRET='unit-test-only-jwt-secret';
 try{
  const sign=(payload:object,algorithm:jwt.Algorithm='HS256')=>jwt.sign(payload,process.env.JWT_SECRET!,{algorithm});
  expect(AuthService.verifyToken(sign({userId:'owner',exp:Math.floor(Date.now()/1000)+60}))).toEqual({userId:'owner'});
  expect(AuthService.verifyToken(sign({userId:'owner'}))).toBe(null);
  expect(AuthService.verifyToken(sign({userId:'owner',exp:1}))).toBe(null);
  expect(AuthService.verifyToken(sign({userId:42,exp:Math.floor(Date.now()/1000)+60}))).toBe(null);
  expect(AuthService.verifyToken(sign({userId:'owner',exp:Math.floor(Date.now()/1000)+60},'HS384'))).toBe(null);
  expect(AuthService.verifyToken('malformed')).toBe(null);
 }finally{if(original===undefined)delete process.env.JWT_SECRET;else process.env.JWT_SECRET=original;}
});
