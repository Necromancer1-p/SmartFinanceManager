import datetime
import os
import sys
import unittest

import jwt

BACKEND_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
if BACKEND_DIR not in sys.path:
    sys.path.insert(0, BACKEND_DIR)

import app as app_module  # noqa: E402
from extensions import db  # noqa: E402
from models import Transaction, User  # noqa: E402


class SmartFinanceBackendTests(unittest.TestCase):
    """Integration tests covering auth, verification, password reset, CRUD, and account deletion."""

    TEST_EMAIL = 'test_suite_user@example.com'
    TEST_USERNAME = 'test_suite_usr'

    def setUp(self):
        self.app = app_module.app
        self.client = self.app.test_client()
        self._cleanup_test_user()

    def tearDown(self):
        self._cleanup_test_user()

    def _cleanup_test_user(self):
        with self.app.app_context():
            user = User.query.filter_by(email=self.TEST_EMAIL).first()
            if user:
                Transaction.query.filter_by(user_id=user.id).delete()
                db.session.delete(user)
                db.session.commit()

    def _register_and_verify(self, password='Password123!'):
        res = self.client.post('/register', json={
            'username': self.TEST_USERNAME,
            'email': self.TEST_EMAIL,
            'password': password,
        })
        self.assertEqual(res.status_code, 201)

        with self.app.app_context():
            user = User.query.filter_by(email=self.TEST_EMAIL).first()
            token = jwt.encode({
                'user_id': user.id,
                'purpose': 'email_verify',
                'exp': datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=10),
            }, self.app.config['SECRET_KEY'], algorithm='HS256')

        res = self.client.post('/verify-email', json={'token': token})
        self.assertEqual(res.status_code, 200)

    def test_health_check(self):
        res = self.client.get('/')
        self.assertEqual(res.status_code, 200)

    def test_register_verify_and_login_flow(self):
        res = self.client.post('/register', json={
            'username': self.TEST_USERNAME,
            'email': self.TEST_EMAIL,
            'password': 'Password123!',
        })
        self.assertEqual(res.status_code, 201)

        # Unverified login must be blocked
        res = self.client.post('/login', json={'email': self.TEST_EMAIL, 'password': 'Password123!'})
        self.assertEqual(res.status_code, 403)
        self.assertTrue(res.get_json().get('needs_verification'))

        with self.app.app_context():
            user = User.query.filter_by(email=self.TEST_EMAIL).first()
            token = jwt.encode({
                'user_id': user.id,
                'purpose': 'email_verify',
                'exp': datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=10),
            }, self.app.config['SECRET_KEY'], algorithm='HS256')

        res = self.client.post('/verify-email', json={'token': token})
        self.assertEqual(res.status_code, 200)

        res = self.client.post('/login', json={'email': self.TEST_EMAIL, 'password': 'Password123!'})
        self.assertEqual(res.status_code, 200)

    def test_forgot_and_reset_password(self):
        self._register_and_verify('OldPassword1!')

        res = self.client.post('/forgot-password', json={'email': self.TEST_EMAIL})
        self.assertEqual(res.status_code, 200)

        with self.app.app_context():
            user = User.query.filter_by(email=self.TEST_EMAIL).first()
            reset_token = jwt.encode({
                'user_id': user.id,
                'purpose': 'password_reset',
                'exp': datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(minutes=10),
            }, self.app.config['SECRET_KEY'], algorithm='HS256')

        res = self.client.post('/reset-password', json={'token': reset_token, 'password': 'NewPassword2!'})
        self.assertEqual(res.status_code, 200)

        # Old password fails, new password succeeds
        self.assertEqual(
            self.client.post('/login', json={'email': self.TEST_EMAIL, 'password': 'OldPassword1!'}).status_code,
            401,
        )
        self.assertEqual(
            self.client.post('/login', json={'email': self.TEST_EMAIL, 'password': 'NewPassword2!'}).status_code,
            200,
        )

    def test_transaction_crud_and_account_deletion(self):
        self._register_and_verify('Secret123!')
        self.assertEqual(
            self.client.post('/login', json={'email': self.TEST_EMAIL, 'password': 'Secret123!'}).status_code,
            200,
        )

        # Invalid negative amount rejected
        res = self.client.post('/add', json={'amount': -5, 'category': 'Food', 'type': 'Expense', 'date': '2026-12-23'})
        self.assertEqual(res.status_code, 400)

        # Valid add
        res = self.client.post('/add', json={'amount': 150.0, 'category': 'Groceries', 'type': 'Expense', 'date': '2026-12-23'})
        self.assertEqual(res.status_code, 201)

        # Dashboard filter
        res = self.client.get('/dashboard?q=Grocer&start_date=2026-12-01&end_date=2026-12-31')
        self.assertEqual(res.status_code, 200)
        data = res.get_json()
        self.assertEqual(len(data['transactions']), 1)
        tx_id = data['transactions'][0]['id']

        # Edit
        res = self.client.post(f'/edit/{tx_id}', json={'amount': 200.0})
        self.assertEqual(res.status_code, 200)

        # Delete transaction
        res = self.client.post(f'/delete/{tx_id}')
        self.assertEqual(res.status_code, 200)

        # Wrong password delete account fails, valid succeeds
        self.assertEqual(self.client.delete('/profile', json={'password': 'Wrong'}).status_code, 401)
        self.assertEqual(self.client.delete('/profile', json={'password': 'Secret123!'}).status_code, 200)


if __name__ == '__main__':
    unittest.main()
