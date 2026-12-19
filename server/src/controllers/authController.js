const jwt = require('jsonwebtoken');
const { z } = require('zod');
const Agency = require('../models/Agency');
const User = require('../models/User');

const registerAgencySchema = z.object({
  agencyName: z.string().min(2).max(120),
  slug: z
    .string()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, 'Slug must contain only lowercase letters, numbers, and hyphens'),
  adminName: z.string().min(2).max(120),
  email: z.string().email(),
  password: z.string().min(8).max(128),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  agencySlug: z.string().min(2).max(80).optional(),
});

function signAccessToken(user) {
  const secret = process.env.JWT_ACCESS_SECRET || 'dev_secret_change_me';
  return jwt.sign(
    {
      sub: user._id.toString(),
      agencyId: user.agencyId.toString(),
      role: user.role,
    },
    secret,
    { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '1h' }
  );
}

async function registerAgency(req, res, next) {
  let createdAgency = null;

  try {
    const parsed = registerAgencySchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const { agencyName, slug, adminName, email, password } = parsed.data;
    const normalizedEmail = email.toLowerCase().trim();

    const existingAgency = await Agency.findOne({ slug }).lean();
    if (existingAgency) {
      return res.status(409).json({
        success: false,
        message: 'An agency with this slug already exists',
      });
    }

    createdAgency = await Agency.create({
      name: agencyName.trim(),
      slug,
      plan: 'starter',
    });

    const createdUser = await User.create({
      agencyId: createdAgency._id,
      name: adminName.trim(),
      email: normalizedEmail,
      passwordHash: password,
      role: 'admin',
    });

    const token = signAccessToken(createdUser);

    return res.status(201).json({
      success: true,
      message: 'Agency and admin user registered',
      data: {
        token,
        agency: {
          id: createdAgency._id,
          name: createdAgency.name,
          slug: createdAgency.slug,
          plan: createdAgency.plan,
        },
        user: {
          id: createdUser._id,
          name: createdUser.name,
          email: createdUser.email,
          role: createdUser.role,
          agencyId: createdUser.agencyId,
        },
      },
    });
  } catch (err) {
    if (createdAgency?._id) {
      await Agency.findByIdAndDelete(createdAgency._id).catch(() => {});
    }

    if (err.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Duplicate agency slug or user email within agency',
      });
    }
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: parsed.error.flatten().fieldErrors,
      });
    }

    const { email, password, agencySlug } = parsed.data;
    const normalizedEmail = email.toLowerCase().trim();

    const filter = { email: normalizedEmail, isActive: true };
    if (agencySlug) {
      const agency = await Agency.findOne({ slug: agencySlug.toLowerCase().trim(), isActive: true }).lean();
      if (!agency) {
        return res.status(401).json({
          success: false,
          message: 'Invalid credentials',
        });
      }
      filter.agencyId = agency._id;
    }

    const user = await User.findOne(filter).select('+passwordHash');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid credentials',
      });
    }

    const token = signAccessToken(user);

    return res.status(200).json({
      success: true,
      message: 'Login successful',
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          agencyId: user.agencyId,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  registerAgency,
  login,
};