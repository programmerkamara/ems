import React from 'react';
import { Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { RootState } from '../../redux/store';

interface RoleBasedRouteProps {
  allowedRoles: string[];
  redirectPath?: string;
  children: React.ReactNode;
}

/**
 * A wrapper component that checks if the user has the required role to access a route
 */
const RoleBasedRoute: React.FC<RoleBasedRouteProps> = ({
  allowedRoles,
  redirectPath = '/forbidden',
  children,
}) => {
  const { user } = useSelector((state: RootState) => state.auth);

  // If no user or no role, redirect to login
  if (!user || !user.role) {
    return <Navigate to="/login" replace />;
  }

  // Check if user's role is in the allowed roles
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to={redirectPath} replace />;
  }

  return <>{children}</>;
};

export default RoleBasedRoute;