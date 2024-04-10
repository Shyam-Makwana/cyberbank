common_paths = [
    '/api/customer/user-info/get-data',
    '/api/customer/user-info/update-profile',
    '/api/customer/user-info/update-password',
    '/api/transaction/get-all'
]

customer_paths = [
    '/api/auth/generate-otp',
    '/api/auth/verify-otp',
    '/api/auth/authorize-profile-transaction',
    '/api/customer/account-summary/get-data',
    '/api/customer/account-summary/add-account',
    '/api/customer/account-summary/delete-account',
    '/api/transaction/create-transaction',
    '/api/transaction/approve-transaction',
    '/api/transaction/reject-transaction',
    '/api/transaction/review-transaction',
    '/api/transaction/collect-request',
    '/api/transaction/approve-collect-request'
]

merchant_paths = [
    '/api/auth/generate-otp',
    '/api/auth/verify-otp',
    '/api/auth/authorize-profile-transaction',
    '/api/customer/account-summary/get-data',
    '/api/customer/account-summary/add-account',
    '/api/customer/account-summary/delete-account',
    '/api/transaction/create-transaction',
    '/api/transaction/review-transaction',
    '/api/transaction/collect-request'
]

employee_paths = [
    '/api/customer/user-info/get-all',
    '/api/transaction/approve-transaction',
    '/api/transaction/reject-transaction',
    '/api/transaction/review-transaction',
    '/api/transaction/get-pending',
    '/api/transaction/get-authorized'
]

manager_paths = [
    '/api/customer/user-info/get-all',
    '/api/transaction/approve-transaction',
    '/api/transaction/reject-transaction',
    '/api/transaction/review-transaction',
    '/api/transaction/get-pending',
    '/api/transaction/get-authorized'
]

admin_paths = [
    '/api/auth/authorize-profile-transaction',
    '/api/customer/account-summary/delete-user',
    '/api/customer/user-info/get-all'
]

