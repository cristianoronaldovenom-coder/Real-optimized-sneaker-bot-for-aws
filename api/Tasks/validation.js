import Joi from 'joi';

export const createTaskSchema = {
  body: Joi.object({
    url: Joi.string().uri().max(2048).required(),
    site_id: Joi.number().integer().required(),
    billing_address_id: Joi.number().integer().optional(),
    shipping_address_id: Joi.number().integer().optional(),
    payment_profile_id: Joi.number().integer().optional(),
    notification_email_address: Joi.string().email().allow('').optional(),
    auto_solve_captchas: Joi.boolean().optional(),
    size: Joi.string().max(20).allow('').optional(),
    style: Joi.string().max(50).allow('').optional(),
    coupon_code: Joi.string().max(100).allow('').optional(),
    keywords: Joi.string().max(500).allow('').optional()
  })
};

export const updateTaskSchema = {
  body: Joi.object({
    url: Joi.string().uri().max(2048).optional(),
    site_id: Joi.number().integer().optional(),
    billing_address_id: Joi.number().integer().optional(),
    shipping_address_id: Joi.number().integer().optional(),
    payment_profile_id: Joi.number().integer().optional(),
    notification_email_address: Joi.string().email().allow('').optional(),
    auto_solve_captchas: Joi.boolean().optional(),
    size: Joi.string().max(20).allow('').optional(),
    style: Joi.string().max(50).allow('').optional(),
    coupon_code: Joi.string().max(100).allow('').optional(),
    keywords: Joi.string().max(500).allow('').optional()
  })
};
