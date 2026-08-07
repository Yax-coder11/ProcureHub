export function getDashboardPath(role) {
  const roleMap = {
    procurement_officer: '/procurement/dashboard',
    manager: '/manager/dashboard',
    vendor: '/vendor/dashboard',
  }

  return roleMap[role] || '/login'
}
