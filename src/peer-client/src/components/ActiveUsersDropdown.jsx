import {
    DropdownMenu,
    DropdownMenuTrigger,
    DropdownMenuContent,
    DropdownMenuItem,
} from "@/components/tiptap-ui-primitive/dropdown-menu";
import { Button, ButtonGroup } from "@/components/tiptap-ui-primitive/button";
import { Card, CardBody } from "@/components/tiptap-ui-primitive/card";
import { UserIcon } from "./tiptap-icons/user-icon";

export function ActiveUsersDropdown({ peers }) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button data-style="ghost">
                    <UserIcon className="tiptap-button-icon" />
                </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent side="bottom" align="start">
                <Card>
                    <CardBody>
                        <ButtonGroup>
                            {peers.length === 0 ? (
                                <DropdownMenuItem asChild disabled>
                                    <Button data-style="ghost">No users online</Button>
                                </DropdownMenuItem>
                            ) : (
                                peers.map((p, i) => (
                                    <DropdownMenuItem key={i} asChild>
                                        <Button data-style="ghost">
                                            <span
                                                className="w-3 h-3 rounded-full mr-2 inline-block"
                                                style={{ backgroundColor: p.color }}
                                            />
                                            {p.name}
                                        </Button>
                                    </DropdownMenuItem>
                                ))
                            )}
                        </ButtonGroup>
                    </CardBody>
                </Card>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}