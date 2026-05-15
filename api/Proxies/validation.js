import Joi from 'joi';

export const createProxySchema = {
  body: Joi.object({
    host: Joi.string().max(255).required(),
    port: Joi.number().integer().min(1).max(65535).required(),
    username: Joi.string().max(255).allow('').optional(),
    password: Joi.string().max(255).allow('').optional()
  })
};

export const updateProxySchema = {
  body: Joi.object({
    host: Joi.string().max(255).optional(),
    port: Joi.number().integer().min(1).max(65535).optional(),
    username: Joi.string().max(255).allow('').optional(),
    password: Joi.string().max(255).allow('').optional()
  })
};
