import { HardhatRuntimeEnvironment } from "hardhat/types";
import { DeployFunction } from "hardhat-deploy/types";

const func: DeployFunction = async function (hre: HardhatRuntimeEnvironment) {
  const { deployments, getNamedAccounts } = hre;
  const { deploy } = deployments;
  const { deployer } = await getNamedAccounts();

  console.log("Deploying EncryptedWill with account:", deployer);

  const contract = await deploy("EncryptedWill", {
    from: deployer,
    args: [], // no constructor args
    log: true,
    autoMine: true, // speed up deployment on local testnet
  });

  console.log("EncryptedWill deployed to:", contract.address);
};

export default func;
func.tags = ["EncryptedWill"];
