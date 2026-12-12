import request from 'supertest';
import app from '../../src/app.js';

// Registers a user and returns a function that sends requests as them:
//   const ada = await loginAs('ada');
//   await ada('post', '/dashboards', { name: 'Sales Q4' });
export async function loginAs(name) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name, email: `${name}@example.com`, password: 'correct-horse' });

  return (method, path, body) =>
    request(app)[method](`/api${path}`).set('Authorization', `Bearer ${res.body.token}`).send(body);
}
