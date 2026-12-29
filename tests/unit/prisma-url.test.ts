import {it,expect} from 'bun:test';
import {configuredDatasourceUrl} from '../../lib/prisma';

it('uses prepared statements for modern Neon poolers while retaining connection settings',()=>{
 const url=new URL(configuredDatasourceUrl('postgresql://test:password@ep-example-pooler.region.aws.neon.tech/db?sslmode=require&pgbouncer=true&connect_timeout=30','25')!);
 expect(url.searchParams.has('pgbouncer')).toBe(false);
 expect(url.searchParams.get('sslmode')).toBe('require');
 expect(url.searchParams.get('connect_timeout')).toBe('30');
 expect(url.searchParams.get('connection_limit')).toBe('25');
 expect(url.searchParams.get('pool_timeout')).toBe('15');
});

it('preserves legacy pooler settings for other providers and explicit pool bounds',()=>{
 const url=new URL(configuredDatasourceUrl('postgresql://test:password@pooler.example.test/db?pgbouncer=true&connection_limit=7&pool_timeout=9','50')!);
 expect(url.searchParams.get('pgbouncer')).toBe('true');
 expect(url.searchParams.get('connection_limit')).toBe('7');
 expect(url.searchParams.get('pool_timeout')).toBe('9');
 expect(configuredDatasourceUrl('invalid-url')).toBe('invalid-url');
});
