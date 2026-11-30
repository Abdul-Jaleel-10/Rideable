const express = require('express');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const User = require('../models/User');
const Driver = require('../models/Driver');
const Ride = require('../models/Ride');
const Payment = require('../models/Payment');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');

const router = express.Router();

// Admin dashboard stats
router.get('/dashboard', authenticateToken, authorizeRoles('admin'), async (_req, res) => {
  try {
    const [users, drivers, rides, payments] = await Promise.all([
      User.find().lean(),
      Driver.find().lean(),
      Ride.find().lean(),
      Payment.find().lean(),
    ]);

    const stats = {
      users: {
        total: users.length,
        active: users.filter((u) => u.isActive).length,
        drivers: users.filter((u) => u.role === 'driver').length,
      },
      drivers: {
        total: drivers.length,
        verified: drivers.filter((d) => d.isVerified).length,
        online: drivers.filter((d) => d.isOnline).length,
        membershipPlans: {
          basic: drivers.filter((d) => d.membershipPlan === 'basic').length,
          premium: drivers.filter((d) => d.membershipPlan === 'premium').length,
          pro: drivers.filter((d) => d.membershipPlan === 'pro').length,
        },
      },
      rides: {
        total: rides.length,
        completed: rides.filter((r) => r.status === 'completed').length,
        cancelled: rides.filter((r) => r.status === 'cancelled').length,
        active: rides.filter((r) =>
          [
            'searching',
            'driver_assigned',
            'driver_accepted',
            'driver_arriving',
            'driver_arrived',
            'in_progress',
            'requested',
            'accepted',
            'arrived',
            'started',
          ].includes(r.status)
        ).length,
        types: {
          standard_car: rides.filter((r) => r.vehicleType === 'standard_car' || r.type === 'normal').length,
          premium_car: rides.filter((r) => r.vehicleType === 'premium_car').length,
          shared_car: rides.filter((r) => r.vehicleType === 'shared_car' || r.type === 'carpool').length,
          standard_auto: rides.filter((r) => r.vehicleType === 'standard_auto').length,
          shared_auto: rides.filter((r) => r.vehicleType === 'shared_auto' || r.type === 'ride_sharing').length,
          bike_taxi: rides.filter((r) => r.vehicleType === 'bike_taxi').length,
        },
      },
      payments: {
        total: payments.length,
        completed: payments.filter((p) => p.status === 'completed').length,
        pending: payments.filter((p) => p.status === 'pending').length,
        totalAmount: payments
          .filter((p) => p.status === 'completed')
          .reduce((sum, p) => sum + (p.amount || 0), 0),
      },
    };

    res.json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error('Admin dashboard error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch dashboard data',
    });
  }
});

// Get all users
router.get('/users', authenticateToken, authorizeRoles('admin'), async (_req, res) => {
  try {
    const users = await User.find().select('-password -__v').lean();
    res.json({
      success: true,
      data: users,
    });
  } catch (error) {
    console.error('Admin users fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch users',
    });
  }
});

// Get all drivers
router.get('/drivers', authenticateToken, authorizeRoles('admin'), async (_req, res) => {
  try {
    const [drivers, users] = await Promise.all([
      Driver.find().select('-__v').lean(),
      User.find().select('id name email phone').lean(),
    ]);

    const userMap = new Map(users.map((u) => [u.id, u]));
    const driversWithUserInfo = drivers.map((driver) => {
      const user = userMap.get(driver.userId);
      return {
        ...driver,
        userInfo: user
          ? {
              name: user.name,
              email: user.email,
              phone: user.phone,
            }
          : null,
      };
    });

    res.json({
      success: true,
      data: driversWithUserInfo,
    });
  } catch (error) {
    console.error('Admin drivers fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch drivers',
    });
  }
});

// Verify driver
router.put(
  '/drivers/:driverId/verify',
  authenticateToken,
  authorizeRoles('admin'),
  [body('isVerified').isBoolean().withMessage('isVerified must be a boolean')],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array(),
        });
      }

      const { driverId } = req.params;
      const { isVerified } = req.body;

      const updatedDriver = await Driver.findOneAndUpdate(
        { id: driverId },
        { $set: { isVerified } },
        { new: true }
      );

      if (!updatedDriver) {
        return res.status(404).json({
          success: false,
          message: 'Driver not found',
        });
      }

      res.json({
        success: true,
        message: `Driver ${isVerified ? 'verified' : 'unverified'} successfully`,
        data: updatedDriver.toJSON(),
      });
    } catch (error) {
      console.error('Driver verification error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update driver verification status',
      });
    }
  }
);

// Get all rides
router.get('/rides', authenticateToken, authorizeRoles('admin'), async (_req, res) => {
  try {
    const [rides, users, drivers] = await Promise.all([
      Ride.find().select('-__v').sort({ createdAt: -1 }).lean(),
      User.find().select('id name email phone').lean(),
      Driver.find().select('id userId vehicleDetails').lean(),
    ]);

    const userMap = new Map(users.map((u) => [u.id, u]));
    const driverMap = new Map(drivers.map((d) => [d.id, d]));

    const ridesWithDetails = rides.map((ride) => {
      const user = userMap.get(ride.userId);
      const driver = driverMap.get(ride.driverId);

      return {
        ...ride,
        userInfo: user
          ? {
              name: user.name,
              email: user.email,
              phone: user.phone,
            }
          : null,
        driverInfo: driver
          ? {
              name: userMap.get(driver.userId)?.name,
              vehicle: driver.vehicleDetails,
            }
          : null,
      };
    });

    res.json({
      success: true,
      data: ridesWithDetails,
    });
  } catch (error) {
    console.error('Admin rides fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch rides',
    });
  }
});

// Get all payments
router.get('/payments', authenticateToken, authorizeRoles('admin'), async (_req, res) => {
  try {
    const [payments, users, rides] = await Promise.all([
      Payment.find().select('-__v').sort({ createdAt: -1 }).lean(),
      User.find().select('id name email').lean(),
      Ride.find().select('id pickupLocation dropoffLocation distance').lean(),
    ]);

    const userMap = new Map(users.map((u) => [u.id, u]));
    const rideMap = new Map(rides.map((r) => [r.id, r]));

    const paymentsWithDetails = payments.map((payment) => {
      const user = userMap.get(payment.userId);
      const ride = rideMap.get(payment.rideId);

      return {
        ...payment,
        userInfo: user
          ? {
              name: user.name,
              email: user.email,
            }
          : null,
        rideInfo: ride
          ? {
              pickup: ride.pickupLocation?.address,
              dropoff: ride.dropoffLocation?.address,
              distance: ride.distance,
            }
          : null,
      };
    });

    res.json({
      success: true,
      data: paymentsWithDetails,
    });
  } catch (error) {
    console.error('Admin payments fetch error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch payments',
    });
  }
});

// Process refund
router.put(
  '/payments/:paymentId/refund',
  authenticateToken,
  authorizeRoles('admin'),
  [body('status').isIn(['refunded', 'refund_rejected']).withMessage('Invalid refund status')],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array(),
        });
      }

      const { paymentId } = req.params;
      const { status } = req.body;

      const updatedPayment = await Payment.findOneAndUpdate(
        { id: paymentId },
        { $set: { status } },
        { new: true }
      );

      if (!updatedPayment) {
        return res.status(404).json({
          success: false,
          message: 'Payment not found',
        });
      }

      if (status === 'refunded' && updatedPayment.method === 'wallet') {
        const transaction = {
          id: uuidv4(),
          type: 'credit',
          amount: updatedPayment.amount,
          description: `Refund for payment ${paymentId}`,
          timestamp: new Date().toISOString(),
        };

        await User.findOneAndUpdate(
          { id: updatedPayment.userId },
          {
            $inc: { 'wallet.balance': updatedPayment.amount },
            $push: { 'wallet.transactions': transaction },
          }
        );
      }

      res.json({
        success: true,
        message: `Payment ${status} successfully`,
        data: updatedPayment.toJSON(),
      });
    } catch (error) {
      console.error('Payment refund error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to process refund',
      });
    }
  }
);

// Suspend/activate user
router.put(
  '/users/:userId/status',
  authenticateToken,
  authorizeRoles('admin'),
  [body('isActive').isBoolean().withMessage('isActive must be a boolean')],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation failed',
          errors: errors.array(),
        });
      }

      const { userId } = req.params;
      const { isActive } = req.body;

      const updatedUser = await User.findOneAndUpdate(
        { id: userId },
        { $set: { isActive } },
        { new: true }
      );

      if (!updatedUser) {
        return res.status(404).json({
          success: false,
          message: 'User not found',
        });
      }

      res.json({
        success: true,
        message: `User ${isActive ? 'activated' : 'suspended'} successfully`,
        data: updatedUser.toJSON(),
      });
    } catch (error) {
      console.error('User status update error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to update user status',
      });
    }
  }
);

module.exports = router;
