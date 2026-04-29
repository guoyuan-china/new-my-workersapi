import { renderHtml } from "./renderHtml";
import { Hono } from 'hono';


// 定义环境变量类型
type Bindings = {
	DB: D1Database;
};

const app = new Hono<{ Bindings: Bindings }>();

// 1. 全局挂载 CORS 中间件 (允许你的前端网址访问)
app.use('/*', async (c, next) => {
	await next();
	c.res.headers.set('Access-Control-Allow-Origin', '*'); // 生产环境建议替换为你的前端具体域名
	c.res.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
	c.res.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
});

// 处理浏览器预检请求 (OPTIONS)
app.options('/*', (c) => {
	return c.text('OK', 200);
});

// 2. 实现 CRUD 接口

// app.get('/user/info', (c) => c.text('Hello Cloudflare Workers!'))
app.get('/api/user/info', async (c) => {
	try {
		const {results} = await c.env.DB.prepare(
			'SELECT * FROM comments;'
		).all();

		console.log('🔴 数据库查询结果:', results);

		return c.json({
			success: true,
			data: results
		}, 200)
	} catch (e) {
		return c.json({
			success: false,
			error: (e as Error).message
		}, 500)
	}
	// const result = {name: '3', age: 44}
	// return c.json({success: true, name: result}, 200)
});
// [C] Create: 创建数据
app.post('/api/items', async (c) => {
	const { name } = await c.req.json<{ name: string }>();
	if (!name) return c.json({ error: 'Name is required' }, 400);

	const { DB } = c.env;
	const result = await DB.prepare('INSERT INTO items (name) VALUES (?)').bind(name).run();

	return c.json({ success: true, id: result.meta.last_row_id }, 201);
});

// [R] Read: 读取列表
app.get('/api/items', async (c) => {
	const { DB } = c.env;
	const { results } = await DB.prepare('SELECT * FROM items').all();
	return c.json(results);
});

// [U] Update: 更新数据
app.put('/api/items/:id', async (c) => {
	const id = c.req.param('id');
	const { name } = await c.req.json<{ name: string }>();
	const { DB } = c.env;

	await DB.prepare('UPDATE items SET name = ? WHERE id = ?').bind(name, id).run();
	return c.json({ success: true });
});

// [D] Delete: 删除数据
app.delete('/api/items/:id', async (c) => {
	const id = c.req.param('id');
	const { DB } = c.env;

	await DB.prepare('DELETE FROM items WHERE id = ?').bind(id).run();
	return c.json({ success: true });
});

export default app;