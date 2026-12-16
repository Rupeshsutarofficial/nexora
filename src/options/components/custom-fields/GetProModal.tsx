import React from "react";
import { Modal } from "react-bootstrap";

import { GetMessage } from "src/common/helpers";

type Props = {
  isOpen: boolean;
  onClose: () => void;
};

const GetProModal = (props: Props) => {
  return (
    <Modal show={props.isOpen} onHide={props.onClose}>
      <Modal.Header closeButton>
        <Modal.Title>{GetMessage("upgradeToGiPro")}</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        <p>Additional custom developer fields are limited in this local edition.</p>

        <div className="alert alert-info">
          <p>Nexora focuses on real property data; developer field profiles are optional.</p>
          <ul>
            <li>
              Create <b>UNLIMITED</b> custom fields.
            </li>
            <li>Sync your settings across all you browsers</li>
            <li>Create URL-specific custom fields (multiple profiles)</li>
          </ul>
        </div>
      </Modal.Body>
      <Modal.Footer className="justify-content-center">
        <button type="button" className="btn btn-secondary" onClick={props.onClose}>
          {GetMessage("close")}
        </button>
      </Modal.Footer>
    </Modal>
  );
};

export default GetProModal;
