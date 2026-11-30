const express = require('express');
const { body, validationResult } = require('express-validator');
const { v4: uuidv4 } = require('uuid');
const Payment = require('../models/Payment');
const Ride = require('../models/Ride');
const User = require('../models/User');
const { authenticateToken } = require('../middleware/auth');
const { sendNotification } = require('../utils/notificationService');

const router = express.Router();

// Process payment (supports both solo rides and individual shared-ride passengers)
router.post(
  '/process',
  authenticateToken,
  [
    body('rideId').notEmpty().withMessage('Ride ID is required'),
    body('amount').optional().isNumeric().withMessage('Amount must be a number'),
    body('method').isIn(['wallet', 'upi', 'card', 'cash']).withMessage('Invalid payment method'),
  ],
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

      const { rideId, method } = req.body;
      const ride = await Ride.findOne({ id: rideId });
      if (!ride) {
        return res.status(404).json({ success: false, message: 'Ride not found' });
      }

      const passengerEntry = ride.passengers?.find(
        (p) => p.userId === req.user.id && p.status !== 'cancelled'
      );
      const isPrimaryOwner = ride.userId === req.user.id;

      if (!isPrimaryOwner && !passengerEntry) {
        return res.status(403).json({ success: false, message: 'Unauthorized to pay for this ride' });
      }

      // Determine authoritative amount from backend ride/passenger record
      const amount = passengerEntry
        ? Number(passengerEntry.fare)
        : Number(req.body.amount || ride.fare?.total || 0);

      // Prevent duplicate payment for the same user + ride
      const existingCompleted = await Payment.findOne({
        userId: req.user.id,
        rideId,
        status: 'completed',
      });
      if (existingCompleted || (passengerEntry && passengerEntry.paymentStatus === 'paid') || (!passengerEntry && ride.paymentStatus === 'paid')) {
        return res.status(400).json({ success: false, message: 'Your ride fare has already been paid' });
      }

      if (method === 'wallet') {
        // Atomic debit only if sufficient balance exists
        const transaction = {
          id: uuidv4(),
          type: 'debit',
          amount: -amount,
          description: `Ride payment (${ride.vehicleType?.replace(/_/g, ' ') || 'ride'}) - ${rideId.slice(0, 8)}`,
          timestamp: new Date().toISOString(),
        };

        const debitedUser = await User.findOneAndUpdate(
          { id: req.user.id, 'wallet.balance': { $gte: amount } },
          {
            $inc: { 'wallet.balance': -amount },
            $push: { 'wallet.transactions': transaction },
          },
          { new: true }
        );

        if (!debitedUser) {
          return res.status(400).json({ success: false, message: 'Insufficient wallet balance' });
        }
      }

      // Reuse existing pending payment record for this user & ride if present, else create one
      const txnId = `TXN_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      let payment = await Payment.findOneAndUpdate(
        { userId: req.user.id, rideId, status: 'pending' },
        {
          $set: {
            amount,
            method,
            status: 'completed',
            transactionId: txnId,
            gatewayResponse: {
              transactionId: txnId,
              status: 'success',
              timestamp: new Date().toISOString(),
            },
          },
        },
        { new: true }
      );

      if (!payment) {
        payment = await Payment.create({
          userId: req.user.id,
          rideId,
          amount,
          method,
          status: 'completed',
          transactionId: txnId,
          gatewayResponse: {
            transactionId: txnId,
            status: 'success',
            timestamp: new Date().toISOString(),
          },
        });
      }

      // Update passenger payment status or ride payment status
      if (passengerEntry) {
        await Ride.findOneAndUpdate(
          { id: rideId, 'passengers.userId': req.user.id },
          {
            $set: {
              'passengers.$.paymentStatus': 'paid',
              'passengers.$.paymentMethod': method,
              'passengers.$.paymentId': payment.id,
            },
          }
        );
        // Check if all active passengers have paid
        const fresh = await Ride.findOne({ id: rideId });
        const allPaid = fresh.passengers
          .filter((p) => p.status !== 'cancelled')
          .every((p) => p.paymentStatus === 'paid');
        if (allPaid) {
          await Ride.findOneAndUpdate({ id: rideId }, { $set: { paymentStatus: 'paid' } });
        }
      } else {
        await Ride.findOneAndUpdate({ id: rideId }, { $set: { paymentStatus: 'paid', paymentMethod: method } });
      }

      const io = req.app.get('io');
      await sendNotification(io, {
        userId: req.user.id,
        rideId,
        type: 'payment_completed',
        title: 'Payment Successful',
        message: `₹${amount} paid via ${method.toUpperCase()} for your ride.`,
      });

      res.json({
        success: true,
        message: 'Payment completed successfully',
        data: {
          paymentId: payment.id,
          transactionId: payment.transactionId,
          amount,
          method,
          status: 'completed',
        },
      });
    } catch (error) {
      console.error('Payment processing error:', error);
      res.status(500).json({ success: false, message: 'Payment processing failed' });
    }
  }
);

// Get payment status
router.get('/status/:paymentId', authenticateToken, async (req, res) => {
  try {
    const { paymentId } = req.params;
    const payment = await Payment.findOne({ id: paymentId });
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });
    if (payment.userId !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Unauthorized to view this payment' });
    }
    res.json({ success: true, data: payment.toJSON() });
  } catch (error) {
    console.error('Payment status error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch payment status' });
  }
});

// Get payment history
router.get('/history', authenticateToken, async (req, res) => {
  try {
    const userPayments = await Payment.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json({ success: true, data: userPayments.map((p) => p.toJSON()) });
  } catch (error) {
    console.error('Payment history error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch payment history' });
  }
});

// Request refund
router.post(
  '/refund',
  authenticateToken,
  [
    body('paymentId').notEmpty().withMessage('Payment ID is required'),
    body('reason').notEmpty().withMessage('Refund reason is required'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }

      const { paymentId, reason } = req.body;
      const payment = await Payment.findOne({ id: paymentId });
      if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' });
      if (payment.userId !== req.user.id) {
        return res.status(403).json({ success: false, message: 'Unauthorized to request refund for this payment' });
      }
      if (payment.status !== 'completed') {
        return res.status(400).json({ success: false, message: 'Can only request refund for completed payments' });
      }

      const updatedPayment = await Payment.findOneAndUpdate(
        { id: paymentId },
        { $set: { status: 'refund_requested', refundReason: reason, refundAmount: payment.amount } },
        { new: true }
      );

      res.json({ success: true, message: 'Refund request submitted successfully', data: updatedPayment.toJSON() });
    } catch (error) {
      console.error('Refund request error:', error);
      res.status(500).json({ success: false, message: 'Failed to request refund' });
    }
  }
);

// Get wallet balance & recent transactions (newest first)
router.get('/wallet', authenticateToken, async (req, res) => {
  try {
    const user = await User.findOne({ id: req.user.id });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const transactions = [...(user.wallet.transactions || [])].reverse().slice(0, 20);
    res.json({
      success: true,
      data: {
        balance: user.wallet.balance,
        transactions,
      },
    });
  } catch (error) {
    console.error('Wallet balance error:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch wallet balance' });
  }
});

// Add money to wallet
router.post(
  '/wallet/add',
  authenticateToken,
  [
    body('amount').isNumeric().withMessage('Amount must be a number'),
    body('amount').isFloat({ min: 1 }).withMessage('Amount must be at least 1'),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });
      }

      const amount = Number(req.body.amount);
      const transaction = {
        id: uuidv4(),
        type: 'credit',
        amount,
        description: 'Wallet top-up',
        timestamp: new Date().toISOString(),
      };

      const updatedUser = await User.findOneAndUpdate(
        { id: req.user.id },
        {
          $inc: { 'wallet.balance': amount },
          $push: { 'wallet.transactions': transaction },
        },
        { new: true }
      );

      if (!updatedUser) return res.status(404).json({ success: false, message: 'User not found' });

      res.json({
        success: true,
        message: 'Money added to wallet successfully',
        data: { balance: updatedUser.wallet.balance, transaction },
      });
    } catch (error) {
      console.error('Wallet add error:', error);
      res.status(500).json({ success: false, message: 'Failed to add money to wallet' });
    }
  }
);

module.exports = router;
