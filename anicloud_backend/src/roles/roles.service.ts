import { InjectRepository } from '@nestjs/typeorm';
import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { Role } from './entities/role.entity.js';
import { EntityManager, Repository } from 'typeorm';
import { IApiResponse } from '../lib/common/api-response.interface.js';
import { IRole, RoleName } from './entities/role.interface.js';
import { User } from '../users/entities/user.entity.js';

@Injectable()
export class RolesService {
  private readonly logger = new Logger(RolesService.name);
  constructor(
    @InjectRepository(Role)
    private roleRepository: Repository<Role>,

    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  /**
   * Retrieves all roles available in the system.
   *
   * @returns Standardized API response containing the list of `Role` entities in `data`.
   */
  async findAll(): Promise<IApiResponse<Role[]>> {
    const roles = await this.roleRepository.find();

    this.logger.debug(`Fetched ${roles.length} roles`);
    return {
      message: 'Roles fetched',
      data: roles,
    };
  }

  /**
   * Retrieves a single role by its numeric identifier.
   *
   * @param roleId - Unique identifier of the role.
   * @returns Standardized API response containing the found `Role` entity in `data`.
   *
   * @throws {NotFoundException} If no role exists with the given `roleId`.
   */
  async findById(roleId: number): Promise<IApiResponse<Role>> {
    const role = await this.roleRepository.findOne({ where: { id: roleId } });

    if (role == null) {
      this.logger.warn(`Role not found: roleId=${roleId}`);
      throw new NotFoundException(`Role with ID ${roleId} not found`);
    }

    this.logger.debug(`Fetched role: roleId=${roleId}`);
    return {
      message: 'Role fetched',
      data: role,
    };
  }

  /**
   * Assigns the default `USER` role to a user if it is not already assigned.
   *
   * Supports running inside an existing TypeORM transaction via an optional
   * `EntityManager`; otherwise falls back to the injected repositories.
   *
   * @param userId - Unique identifier of the target user.
   * @param manager - Optional transactional `EntityManager` for atomic operations.
   * @returns Resolves once the role check or assignment completes.
   *
   * @throws {NotFoundException} If the default `USER` role or target user does not exist.
   */
  async assignDefaultRoleToUser(
    userId: number,
    manager?: EntityManager,
  ): Promise<void> {
    const roleRepo = manager
      ? manager.getRepository(Role)
      : this.roleRepository;
    const userRepo = manager
      ? manager.getRepository(User)
      : this.userRepository;

    // 1. Знаходимо дефолтну роль у БД
    const defaultRole = await roleRepo.findOne({
      where: { name: RoleName.USER },
    });

    if (!defaultRole) {
      this.logger.warn(
        `Default role missing in database: roleName=${RoleName.USER}, userId=${userId}`,
      );
      throw new NotFoundException(
        `Default role "${RoleName.USER}" not found in database`,
      );
    }

    // 2. Дістаємо користувача разом із його ролями
    const user = await userRepo.findOne({
      where: { id: userId },
      relations: { roles: true },
    });

    if (!user) {
      this.logger.warn(
        `User not found during role assignment: userId=${userId}`,
      );
      throw new NotFoundException(`User with id "${userId}" not found`);
    }

    // 3. Перевіряємо, чи роль уже призначена
    const alreadyAssigned = user.roles.some(
      (role: IRole) => role.id === defaultRole.id,
    );

    if (alreadyAssigned) {
      this.logger.debug(
        `Default role already assigned: userId=${userId}, role=${RoleName.USER}`,
      );
      return;
    }

    // 4. Додаємо роль у зв'язок та зберігаємо
    user.roles.push(defaultRole);
    await userRepo.save(user);
    this.logger.log(
      `Assigned default role to user: userId=${userId}, role=${RoleName.USER}, transactional=${Boolean(manager)}`,
    );
  }
}
