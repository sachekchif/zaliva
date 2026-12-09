import { handleCount, type Db } from '../../src/lib/api';

export const onRequestGet: PagesFunction<{ DB: Db }> = ({ env }) => handleCount(env.DB);
