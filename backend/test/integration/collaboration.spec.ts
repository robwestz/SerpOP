import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import * as request from 'supertest';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { getTestDatabaseConfig } from '../setup';
import { CollaborationModule } from '../../src/modules/collaboration/collaboration.module';
import { Team } from '../../src/modules/collaboration/entities/team.entity';
import { TeamMember } from '../../src/modules/collaboration/entities/team-member.entity';
import { Invitation } from '../../src/modules/collaboration/entities/invitation.entity';
import { Comment } from '../../src/modules/collaboration/entities/comment.entity';
import { ActivityLog } from '../../src/modules/collaboration/entities/activity-log.entity';
import { User } from '../../src/database/entities/user.entity';
import { Tenant } from '../../src/database/entities/tenant.entity';
import { generateTestToken } from '../helpers/test-helpers';

/**
 * Collaboration Integration Tests
 * Tests teams, members, invitations, RBAC (66 permissions), comments, and activity logs
 */
describe('Collaboration (E2E)', () => {
  let app: INestApplication;
  let teamRepo: Repository<Team>;
  let memberRepo: Repository<TeamMember>;
  let invitationRepo: Repository<Invitation>;
  let commentRepo: Repository<Comment>;
  let activityRepo: Repository<ActivityLog>;
  let userRepo: Repository<User>;
  let tenantRepo: Repository<Tenant>;
  let testUser: User;
  let testTenant: Tenant;
  let authToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: './test/.env.test',
        }),
        TypeOrmModule.forRoot(getTestDatabaseConfig()),
        TypeOrmModule.forFeature([
          Team,
          TeamMember,
          Invitation,
          Comment,
          ActivityLog,
          User,
          Tenant,
        ]),
        CollaborationModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

    teamRepo = moduleFixture.get(getRepositoryToken(Team));
    memberRepo = moduleFixture.get(getRepositoryToken(TeamMember));
    invitationRepo = moduleFixture.get(getRepositoryToken(Invitation));
    commentRepo = moduleFixture.get(getRepositoryToken(Comment));
    activityRepo = moduleFixture.get(getRepositoryToken(ActivityLog));
    userRepo = moduleFixture.get(getRepositoryToken(User));
    tenantRepo = moduleFixture.get(getRepositoryToken(Tenant));

    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    // Clean database
    await activityRepo.query('DELETE FROM activity_logs');
    await commentRepo.query('DELETE FROM comments');
    await invitationRepo.query('DELETE FROM invitations');
    await memberRepo.query('DELETE FROM team_members');
    await teamRepo.query('DELETE FROM teams');
    await userRepo.query('DELETE FROM users');
    await tenantRepo.query('DELETE FROM tenants');

    // Create test tenant
    testTenant = await tenantRepo.save({
      name: 'Test Company',
      slug: 'test-company',
      subscriptionTier: 'professional',
    });

    // Create test user
    testUser = await userRepo.save({
      email: 'test@example.com',
      firstName: 'Test',
      lastName: 'User',
      passwordHash: 'hashed_password',
      tenantId: testTenant.id,
      role: 'owner',
    });

    authToken = generateTestToken({
      sub: testUser.id,
      email: testUser.email,
      tenantId: testTenant.id,
      role: 'owner',
    });
  });

  describe('Team Management', () => {
    it('should create a new team', async () => {
      const teamDto = {
        name: 'SEO Team',
        description: 'Team for SEO projects',
        isDefault: false,
      };

      const response = await request(app.getHttpServer())
        .post('/collaboration/teams')
        .set('Authorization', authToken)
        .send(teamDto)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.name).toBe('SEO Team');
      expect(response.body.description).toBe('Team for SEO projects');
    });

    it('should list all teams', async () => {
      await teamRepo.save([
        {
          tenantId: testTenant.id,
          name: 'Team 1',
          createdById: testUser.id,
        },
        {
          tenantId: testTenant.id,
          name: 'Team 2',
          createdById: testUser.id,
        },
      ]);

      const response = await request(app.getHttpServer())
        .get('/collaboration/teams')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveLength(2);
      expect(response.body[0]).toHaveProperty('name');
      expect(response.body[0]).toHaveProperty('memberCount');
    });

    it('should get team by ID with members', async () => {
      const team = await teamRepo.save({
        tenantId: testTenant.id,
        name: 'Test Team',
        createdById: testUser.id,
      });

      await memberRepo.save({
        teamId: team.id,
        userId: testUser.id,
        role: 'owner',
      });

      const response = await request(app.getHttpServer())
        .get(`/collaboration/teams/${team.id}`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body.id).toBe(team.id);
      expect(response.body).toHaveProperty('members');
      expect(response.body.members.length).toBeGreaterThan(0);
    });

    it('should update team', async () => {
      const team = await teamRepo.save({
        tenantId: testTenant.id,
        name: 'Old Name',
        createdById: testUser.id,
      });

      const response = await request(app.getHttpServer())
        .patch(`/collaboration/teams/${team.id}`)
        .set('Authorization', authToken)
        .send({ name: 'New Name', description: 'Updated description' })
        .expect(200);

      expect(response.body.name).toBe('New Name');
      expect(response.body.description).toBe('Updated description');
    });

    it('should delete team', async () => {
      const team = await teamRepo.save({
        tenantId: testTenant.id,
        name: 'Delete Team',
        createdById: testUser.id,
      });

      await request(app.getHttpServer())
        .delete(`/collaboration/teams/${team.id}`)
        .set('Authorization', authToken)
        .expect(200);

      const deleted = await teamRepo.findOne({
        where: { id: team.id },
      });
      expect(deleted).toBeNull();
    });
  });

  describe('Member Management', () => {
    let testTeam: Team;
    let member2: User;

    beforeEach(async () => {
      testTeam = await teamRepo.save({
        tenantId: testTenant.id,
        name: 'Member Test Team',
        createdById: testUser.id,
      });

      member2 = await userRepo.save({
        email: 'member2@example.com',
        firstName: 'Member',
        lastName: 'Two',
        passwordHash: 'hashed_password',
        tenantId: testTenant.id,
      });
    });

    it('should add member to team', async () => {
      const response = await request(app.getHttpServer())
        .post(`/collaboration/teams/${testTeam.id}/members`)
        .set('Authorization', authToken)
        .send({
          userId: member2.id,
          role: 'member',
        })
        .expect(201);

      expect(response.body.userId).toBe(member2.id);
      expect(response.body.role).toBe('member');
    });

    it('should list team members', async () => {
      await memberRepo.save([
        {
          teamId: testTeam.id,
          userId: testUser.id,
          role: 'owner',
        },
        {
          teamId: testTeam.id,
          userId: member2.id,
          role: 'member',
        },
      ]);

      const response = await request(app.getHttpServer())
        .get(`/collaboration/teams/${testTeam.id}/members`)
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveLength(2);
      expect(response.body[0]).toHaveProperty('user');
      expect(response.body[0]).toHaveProperty('role');
    });

    it('should update member role', async () => {
      const member = await memberRepo.save({
        teamId: testTeam.id,
        userId: member2.id,
        role: 'member',
      });

      const response = await request(app.getHttpServer())
        .patch(`/collaboration/teams/${testTeam.id}/members/${member.id}`)
        .set('Authorization', authToken)
        .send({ role: 'manager' })
        .expect(200);

      expect(response.body.role).toBe('manager');
    });

    it('should remove member from team', async () => {
      const member = await memberRepo.save({
        teamId: testTeam.id,
        userId: member2.id,
        role: 'member',
      });

      await request(app.getHttpServer())
        .delete(`/collaboration/teams/${testTeam.id}/members/${member.id}`)
        .set('Authorization', authToken)
        .expect(200);

      const removed = await memberRepo.findOne({
        where: { id: member.id },
      });
      expect(removed).toBeNull();
    });
  });

  describe('Invitations', () => {
    let testTeam: Team;

    beforeEach(async () => {
      testTeam = await teamRepo.save({
        tenantId: testTenant.id,
        name: 'Invitation Test Team',
        createdById: testUser.id,
      });
    });

    it('should send email invitation', async () => {
      const invitationDto = {
        email: 'newmember@example.com',
        role: 'member',
        teamId: testTeam.id,
        message: 'Join our team!',
      };

      const response = await request(app.getHttpServer())
        .post('/collaboration/invitations')
        .set('Authorization', authToken)
        .send(invitationDto)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body).toHaveProperty('token');
      expect(response.body.email).toBe('newmember@example.com');
      expect(response.body.status).toBe('pending');
    });

    it('should list pending invitations', async () => {
      await invitationRepo.save([
        {
          tenantId: testTenant.id,
          teamId: testTeam.id,
          email: 'invite1@example.com',
          role: 'member',
          token: 'token1',
          status: 'pending',
          invitedById: testUser.id,
        },
        {
          tenantId: testTenant.id,
          teamId: testTeam.id,
          email: 'invite2@example.com',
          role: 'member',
          token: 'token2',
          status: 'pending',
          invitedById: testUser.id,
        },
      ]);

      const response = await request(app.getHttpServer())
        .get('/collaboration/invitations')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveLength(2);
      expect(response.body[0].status).toBe('pending');
    });

    it('should accept invitation', async () => {
      const invitation = await invitationRepo.save({
        tenantId: testTenant.id,
        teamId: testTeam.id,
        email: 'accept@example.com',
        role: 'member',
        token: 'accept_token',
        status: 'pending',
        invitedById: testUser.id,
      });

      const response = await request(app.getHttpServer())
        .post(`/collaboration/invitations/${invitation.token}/accept`)
        .expect(200);

      expect(response.body.status).toBe('accepted');

      // Verify member was added
      const members = await memberRepo.find({
        where: { teamId: testTeam.id },
      });
      expect(members.length).toBeGreaterThan(0);
    });

    it('should decline invitation', async () => {
      const invitation = await invitationRepo.save({
        tenantId: testTenant.id,
        teamId: testTeam.id,
        email: 'decline@example.com',
        role: 'member',
        token: 'decline_token',
        status: 'pending',
        invitedById: testUser.id,
      });

      await request(app.getHttpServer())
        .post(`/collaboration/invitations/${invitation.token}/decline`)
        .expect(200);

      const declined = await invitationRepo.findOne({
        where: { id: invitation.id },
      });
      expect(declined.status).toBe('declined');
    });

    it('should cancel invitation', async () => {
      const invitation = await invitationRepo.save({
        tenantId: testTenant.id,
        teamId: testTeam.id,
        email: 'cancel@example.com',
        role: 'member',
        token: 'cancel_token',
        status: 'pending',
        invitedById: testUser.id,
      });

      await request(app.getHttpServer())
        .delete(`/collaboration/invitations/${invitation.id}`)
        .set('Authorization', authToken)
        .expect(200);

      const cancelled = await invitationRepo.findOne({
        where: { id: invitation.id },
      });
      expect(cancelled.status).toBe('cancelled');
    });

    it('should resend invitation email', async () => {
      const invitation = await invitationRepo.save({
        tenantId: testTenant.id,
        teamId: testTeam.id,
        email: 'resend@example.com',
        role: 'member',
        token: 'resend_token',
        status: 'pending',
        invitedById: testUser.id,
      });

      await request(app.getHttpServer())
        .post(`/collaboration/invitations/${invitation.id}/resend`)
        .set('Authorization', authToken)
        .expect(200);

      const resent = await invitationRepo.findOne({
        where: { id: invitation.id },
      });
      expect(resent.resentAt).toBeDefined();
    });
  });

  describe('RBAC Permissions (66 permissions)', () => {
    it('should list all 66 available permissions', async () => {
      const response = await request(app.getHttpServer())
        .get('/collaboration/permissions')
        .set('Authorization', authToken)
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body.length).toBe(66); // As specified
      expect(response.body[0]).toHaveProperty('name');
      expect(response.body[0]).toHaveProperty('category');
    });

    it('should assign permissions to team member', async () => {
      const team = await teamRepo.save({
        tenantId: testTenant.id,
        name: 'Permission Test Team',
        createdById: testUser.id,
      });

      const member = await memberRepo.save({
        teamId: team.id,
        userId: testUser.id,
        role: 'member',
      });

      const response = await request(app.getHttpServer())
        .post(`/collaboration/teams/${team.id}/members/${member.id}/permissions`)
        .set('Authorization', authToken)
        .send({
          permissions: ['projects.read', 'projects.create', 'keywords.read'],
        })
        .expect(200);

      expect(response.body.permissions).toContain('projects.read');
      expect(response.body.permissions).toContain('projects.create');
    });

    it('should check member permissions', async () => {
      const team = await teamRepo.save({
        tenantId: testTenant.id,
        name: 'Check Permission Team',
        createdById: testUser.id,
      });

      const member = await memberRepo.save({
        teamId: team.id,
        userId: testUser.id,
        role: 'member',
        permissions: ['projects.read', 'keywords.read'],
      });

      const response = await request(app.getHttpServer())
        .post(`/collaboration/permissions/check`)
        .set('Authorization', authToken)
        .send({
          teamId: team.id,
          permission: 'projects.read',
        })
        .expect(200);

      expect(response.body.hasPermission).toBe(true);
    });

    it('should revoke permissions', async () => {
      const team = await teamRepo.save({
        tenantId: testTenant.id,
        name: 'Revoke Permission Team',
        createdById: testUser.id,
      });

      const member = await memberRepo.save({
        teamId: team.id,
        userId: testUser.id,
        role: 'member',
        permissions: ['projects.read', 'projects.create', 'projects.update'],
      });

      const response = await request(app.getHttpServer())
        .delete(`/collaboration/teams/${team.id}/members/${member.id}/permissions`)
        .set('Authorization', authToken)
        .send({
          permissions: ['projects.update'],
        })
        .expect(200);

      expect(response.body.permissions).not.toContain('projects.update');
      expect(response.body.permissions).toContain('projects.read');
    });
  });

  describe('Comment Threads', () => {
    it('should create a comment on a resource', async () => {
      const commentDto = {
        resourceType: 'project',
        resourceId: 'proj-123',
        content: 'This is a test comment',
      };

      const response = await request(app.getHttpServer())
        .post('/collaboration/comments')
        .set('Authorization', authToken)
        .send(commentDto)
        .expect(201);

      expect(response.body).toHaveProperty('id');
      expect(response.body.content).toBe('This is a test comment');
      expect(response.body.authorId).toBe(testUser.id);
    });

    it('should list comments for a resource', async () => {
      await commentRepo.save([
        {
          tenantId: testTenant.id,
          resourceType: 'project',
          resourceId: 'proj-123',
          content: 'Comment 1',
          authorId: testUser.id,
        },
        {
          tenantId: testTenant.id,
          resourceType: 'project',
          resourceId: 'proj-123',
          content: 'Comment 2',
          authorId: testUser.id,
        },
      ]);

      const response = await request(app.getHttpServer())
        .get('/collaboration/comments')
        .set('Authorization', authToken)
        .query({ resourceType: 'project', resourceId: 'proj-123' })
        .expect(200);

      expect(response.body).toHaveLength(2);
    });

    it('should reply to a comment', async () => {
      const parentComment = await commentRepo.save({
        tenantId: testTenant.id,
        resourceType: 'project',
        resourceId: 'proj-123',
        content: 'Parent comment',
        authorId: testUser.id,
      });

      const response = await request(app.getHttpServer())
        .post(`/collaboration/comments/${parentComment.id}/reply`)
        .set('Authorization', authToken)
        .send({ content: 'Reply comment' })
        .expect(201);

      expect(response.body.parentId).toBe(parentComment.id);
      expect(response.body.content).toBe('Reply comment');
    });

    it('should update a comment', async () => {
      const comment = await commentRepo.save({
        tenantId: testTenant.id,
        resourceType: 'project',
        resourceId: 'proj-123',
        content: 'Original content',
        authorId: testUser.id,
      });

      const response = await request(app.getHttpServer())
        .patch(`/collaboration/comments/${comment.id}`)
        .set('Authorization', authToken)
        .send({ content: 'Updated content' })
        .expect(200);

      expect(response.body.content).toBe('Updated content');
      expect(response.body.isEdited).toBe(true);
    });

    it('should delete a comment', async () => {
      const comment = await commentRepo.save({
        tenantId: testTenant.id,
        resourceType: 'project',
        resourceId: 'proj-123',
        content: 'Delete me',
        authorId: testUser.id,
      });

      await request(app.getHttpServer())
        .delete(`/collaboration/comments/${comment.id}`)
        .set('Authorization', authToken)
        .expect(200);

      const deleted = await commentRepo.findOne({
        where: { id: comment.id },
      });
      expect(deleted).toBeNull();
    });

    it('should mention users in comments', async () => {
      const response = await request(app.getHttpServer())
        .post('/collaboration/comments')
        .set('Authorization', authToken)
        .send({
          resourceType: 'project',
          resourceId: 'proj-123',
          content: 'Hey @john, check this out!',
          mentions: [testUser.id],
        })
        .expect(201);

      expect(response.body.mentions).toContain(testUser.id);
    });
  });

  describe('Activity Logging', () => {
    beforeEach(async () => {
      await activityRepo.save([
        {
          tenantId: testTenant.id,
          userId: testUser.id,
          action: 'team.created',
          resourceType: 'team',
          resourceId: 'team-123',
          details: { name: 'New Team' },
        },
        {
          tenantId: testTenant.id,
          userId: testUser.id,
          action: 'member.added',
          resourceType: 'team_member',
          resourceId: 'member-456',
          details: { email: 'newmember@example.com' },
        },
      ]);
    });

    it('should list activity logs', async () => {
      const response = await request(app.getHttpServer())
        .get('/collaboration/activity')
        .set('Authorization', authToken)
        .expect(200);

      expect(response.body).toHaveProperty('data');
      expect(response.body.data.length).toBeGreaterThan(0);
    });

    it('should filter activity by action type', async () => {
      const response = await request(app.getHttpServer())
        .get('/collaboration/activity')
        .set('Authorization', authToken)
        .query({ action: 'team.created' })
        .expect(200);

      expect(response.body.data.every(log => log.action === 'team.created')).toBe(true);
    });

    it('should filter activity by user', async () => {
      const response = await request(app.getHttpServer())
        .get('/collaboration/activity')
        .set('Authorization', authToken)
        .query({ userId: testUser.id })
        .expect(200);

      expect(response.body.data.every(log => log.userId === testUser.id)).toBe(true);
    });

    it('should get activity for specific resource', async () => {
      const response = await request(app.getHttpServer())
        .get('/collaboration/activity')
        .set('Authorization', authToken)
        .query({ resourceType: 'team', resourceId: 'team-123' })
        .expect(200);

      expect(response.body.data.every(log =>
        log.resourceType === 'team' && log.resourceId === 'team-123'
      )).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should handle invalid team ID', async () => {
      await request(app.getHttpServer())
        .get('/collaboration/teams/invalid-uuid')
        .set('Authorization', authToken)
        .expect(400);
    });

    it('should prevent unauthorized team access', async () => {
      const otherTenant = await tenantRepo.save({
        name: 'Other Company',
        slug: 'other-company',
      });

      const team = await teamRepo.save({
        tenantId: otherTenant.id,
        name: 'Other Team',
        createdById: testUser.id,
      });

      await request(app.getHttpServer())
        .get(`/collaboration/teams/${team.id}`)
        .set('Authorization', authToken)
        .expect(403);
    });

    it('should handle missing authentication', async () => {
      await request(app.getHttpServer())
        .get('/collaboration/teams')
        .expect(401);
    });
  });
});
