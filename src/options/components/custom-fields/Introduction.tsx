import React from "react";

import { GetMessage } from "src/common/helpers";

const Introduction = () => {
  return (
    <div>
      <p>{GetMessage("customFields_intro")}</p>
    </div>
  );
};

export default Introduction;
