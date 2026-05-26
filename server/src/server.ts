import fastify from 'fastify'
import fastifyJwt from '@fastify/jwt'
import cors from '@fastify/cors'
import 'dotenv/config'
import 'reflect-metadata'
import {validateEnv, env} from "../config/env";
import {AppDataSource} from "./db/data-source";
import {authRoutes} from "./modules/auth/auth.routes";


const app = fastify({
    logger: true
})

app.decorate('authenticate', async function authenticate(request, reply) {
    try {
        await request.jwtVerify()
    } catch (error) {
        reply.code(401).send({message: 'Unauthorized'})
    }
})

const start = async () => {
    try {
        validateEnv()

        await app.register(cors, {
            origin: true,
            methods: ['POST', 'GET', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
            allowedHeaders: ['Content-Type', 'Authorization']
        })
        await app.register(fastifyJwt, {secret: env.jwtSecret})

        await app.register(authRoutes, {prefix: '/auth'})

        await AppDataSource.initialize()
        app.log.info(`Database connected`)

        await app.listen({port: env.port, host: env.host})
        app.log.info(`Server is running on PORT ${env.port}`)
    } catch (error) {
        if (AppDataSource.isInitialized) {
            await AppDataSource.destroy()
        }

        app.log.error(error)
        process.exit(1)
    }
}

start()