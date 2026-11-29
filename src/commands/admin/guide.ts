import {
    Declare,
    Command,
    MessageFlags,
    type CommandContext,
    Container,
    TextDisplay,
    PermissionFlagsBits,
} from "seyfert";
import { embedColor } from "../../components/variables/varMain";



//  command information  //

const container = new Container()
.setColor(embedColor)
.addComponents