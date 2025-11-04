import React from "react";

import EndUserLayout from "../layouts/endUserLayout";

interface EndUserPublicRouteProps {
  children: React.ReactNode;
  sideBarToggle?: React.ReactNode;
}

const EndUserPublicRoute: React.FC<EndUserPublicRouteProps> = ({
  children,
}) => {
  return <EndUserLayout>{children}</EndUserLayout>;
};

export default EndUserPublicRoute;
